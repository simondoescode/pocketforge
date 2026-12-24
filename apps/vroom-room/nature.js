// Trees, bushes, grass, rocks and ground: the pictures drawn for them, and the materials that use them.
import * as T from './vendor/three.js';
import { part as P, merge, tube, picture } from './shapes.js';

const HALF = Math.PI / 2, V3 = T.Vector3;
export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }
export const fbm = (x, y, n = 4) => { let s = 0, k = 0.5; for (let i = 0; i < n; i++) { s += noise(x, y) * k; x = x * 2.03 + 17; y = y * 2.03 + 9; k /= 2; } return s; };
export const ridge = (x, y) => { let s = 0, k = 0.55; for (let i = 0; i < 5; i++) { s += (1 - Math.abs(noise(x, y) * 2 - 1)) ** 2 * k; x = x * 2.1 + 31; y = y * 2.1 + 7; k *= 0.48; } return s; };
const dice = seed => { let n = seed * 7919 + 1; return () => (n = (n * 16807) % 2147483647) / 2147483647; };
export const wind = { value: 0 }, linear = { value: 1 };                                           // seconds, moved on by the stage

const kept = new Map(), once = (key, make) => { if (!kept.has(key)) { const m = make(); m.shared = true; kept.set(key, m); } return kept.get(key); };   // each picture is only drawn the first time it is needed

// A picture with holes in it. Where nothing is drawn the colour is filled in, so far-off leaves have no dark edges.
function cutout(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  const d = g.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4), sum = [0, 0, 0]; let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; n++; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, a = d[i + 3], solid = a > 90; for (let k = 0; k < 3; k++) out[o + k] = solid ? d[i + k] : sum[k] / n; out[o + 3] = a; }
  const t = new T.DataTexture(out, w, h); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const stroke = (g, c, w, x0, y0, x1, y1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const DRAW = {
  // One bough of a fir, trunk end on the left.
  pine: (snow, r = dice(5)) => (g, w, h) => {
    g.lineCap = 'round'; const twig = (x, y, a, len, fat) => {
      const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len; stroke(g, '#4a3a28', fat, x, y, X, Y);
      for (let i = 0; i < len * 1.5; i++) { const t = r() ** 0.8, px = x + (X - x) * t, py = y + (Y - y) * t, side = r() < 0.5 ? 1 : -1, b = a + side * (0.5 + r() * 0.6), l = 9 + r() * 9, k = r(); stroke(g, `hsl(${108 + k * 26},${30 + k * 16}%,${15 + r() * 19}%)`, 1.7, px, py, px + Math.cos(b) * l, py + Math.sin(b) * l); }
      if (snow) for (let i = 0; i < len * 0.2; i++) { const t = r(), l = 4 + r() * 6, px = x + (X - x) * t + (r() - 0.5) * 12, py = y + (Y - y) * t + (r() - 0.5) * 12; g.fillStyle = r() < 0.7 ? '#f4f8fd' : '#d3e0ef'; g.beginPath(); g.ellipse(px, py, l, l * 0.55, a, 0, 7); g.fill(); }
    };
    twig(2, h / 2, 0, w * 0.88, 4); for (let i = 0; i < 9; i++) for (const k of [1, -1]) { const t = 0.05 + i * 0.1; twig(w * t, h / 2, k * (0.75 - t * 0.3), h * (0.52 - t * 0.33) * (0.85 + r() * 0.3), 2); }
  },
  leaf: (r = dice(9)) => (g, w, h) => {
    for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = r() * w * 0.34; stroke(g, '#4d3d28', 1.6, w / 2, h / 2, w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); }
    for (let i = 0; i < 330; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * w * 0.44 * (0.75 + 0.25 * Math.sin(a * 5)), l = 6 + r() * 5, k = i / 330, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.fillStyle = `hsl(${76 + r() * 30},${36 + r() * 18}%,${17 + k * 20 + r() * 10}%)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.7, l, 0); g.quadraticCurveTo(0, l * 0.7, -l, 0); g.fill(); g.restore(); }
  },
  grass: (r = dice(3)) => (g, w, h) => { g.lineCap = 'round'; for (let i = 0; i < 95; i++) { const x = w * (0.12 + r() * 0.76), l = h * (0.35 + r() * 0.6), b = (x / w - 0.5) * w * 0.4 + (r() - 0.5) * 34; g.strokeStyle = `hsl(${66 + r() * 26},${34 + r() * 20}%,${26 + r() * 24}%)`; g.lineWidth = 1.6 + r() * 1.8; g.beginPath(); g.moveTo(x, h + 2); g.quadraticCurveTo(x + b * 0.2, h - l * 0.6, x + b, h - l); g.stroke(); } },
  palm: (r = dice(4)) => (g, w, h) => { stroke(g, '#6b7a3c', 4, 0, h / 2, w * 0.96, h / 2); g.lineCap = 'round'; for (let i = 0; i < 62; i++) for (const k of [1, -1]) { const t = i / 62, l = h * 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.14)); stroke(g, `hsl(${80 + r() * 20},40%,${22 + r() * 18}%)`, 3, w * t, h / 2, w * t + l * 0.75, h / 2 + k * l * 0.94); } },
};
export const foliage = kind => once('leaf-' + kind, () => {
  const m = new T.MeshStandardMaterial({ map: cutout(...{ pine: [256, 128, DRAW.pine(false)], snowpine: [256, 128, DRAW.pine(true)], leaf: [256, 256, DRAW.leaf()], grass: [128, 128, DRAW.grass()], palm: [256, 128, DRAW.palm()] }[kind]), vertexColors: true, alphaTest: 0.42, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.85, envMapIntensity: 0.7 });
  const bend = kind === 'grass' ? 'position.y*.12' : 'position.y*position.y*.0011+uv.x*.035';
  m.onBeforeCompile = s => {
    s.uniforms.wind = wind;
    s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      {float q=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17,k=${bend};transformed.x+=(sin(wind*1.3+q)+.4*sin(wind*3.7+q*3.+position.x))*k;transformed.z+=cos(wind*1.1+q)*k*.6;}
      #endif`);
    // Both sides of a leaf catch the light the same way, and far-off leaves are kept from thinning away.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 d=vMapUv*vec2(textureSize(map,0));vec2 e=max(abs(dFdx(d)),abs(dFdy(d)));diffuseColor.a*=1.+clamp(log2(max(e.x,e.y)),0.,5.)*.32;}');
  };
  m.customProgramCacheKey = () => 'leaf' + bend; return m;
});

// Flat cards: each has a middle, a direction to run along, a direction across, and how it is shaded.
function cards(list) {
  const pos = [], uv = [], nor = [], col = [];
  for (const { o, u, v, n0, n1, c0, c1 } of list) {
    const q = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (const [a, b] of q) { pos.push(o.x + u.x * a + v.x * (b - 0.5), o.y + u.y * a + v.y * (b - 0.5), o.z + u.z * a + v.z * (b - 0.5)); uv.push(a, b); const n = a ? n1 : n0, c = a ? c1 : c0; nor.push(n.x, n.y, n.z); col.push(c, c, c); }
  }
  const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); f('position', pos, 3); f('uv', uv, 2); f('normal', nor, 3); f('color', col, 3); return g;
}
export function firTree(seed = 1, tall = 10) {
  const r = dice(seed), list = [], rows = 13;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), y = 1.3 + (tall - 1.7) * t ** 0.92, len = 2.75 * (1 - t) ** 0.8 + 0.42, n = i > rows - 3 ? 4 : 7, off = r() * 6;
    for (let k = 0; k < n; k++) {
      const a = off + (k + r() * 0.5) / n * Math.PI * 2, L = len * (0.8 + r() * 0.35), drop = -0.42 + t * 0.95 + (r() - 0.5) * 0.2, d = new V3(Math.cos(a) * Math.cos(drop), Math.sin(drop), Math.sin(a) * Math.cos(drop)), side = new V3(-Math.sin(a), 0, Math.cos(a)), up = new V3().crossVectors(side, d).normalize(); if (up.y < 0) up.negate();
      const n1 = d.clone().multiplyScalar(0.75).add(new V3(0, 0.75, 0)).normalize(), n0 = new V3(0, 1, 0).add(d.clone().multiplyScalar(0.3)).normalize();
      for (const roll of [0.62, -0.62]) list.push({ o: new V3(0, y, 0), u: d.clone().multiplyScalar(L), v: side.clone().multiplyScalar(Math.cos(roll)).add(up.clone().multiplyScalar(Math.sin(roll))).multiplyScalar(L * 0.62 + 0.25), n0, n1, c0: 0.5 + t * 0.2, c1: 1.05 + t * 0.35 });
    }
  }
  return cards(list);
}
export const trunk = (h, r, c) => merge([P(tube(r * 0.25, r, h, 7), c, [0, h / 2, 0])]);
// A round-headed tree: leafy cards spread over a few balls, shaded as if the whole head were solid.
export function crown(seed, blobs, size = 1.9, per = 15) {
  const r = dice(seed), list = [], mid = new V3(); blobs.forEach(b => mid.add(new V3(b[0], b[1], b[2]))); mid.divideScalar(blobs.length); const lo = Math.min(...blobs.map(b => b[1] - b[3])), hi = Math.max(...blobs.map(b => b[1] + b[3]));
  for (const [x, y, z, R] of blobs) for (let i = 0; i < per; i++) {
    const k = (i + 0.5) / per, e = Math.acos(1 - 1.75 * k), a = i * 2.4 + r(), out = new V3(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)), c = new V3(x, y, z).addScaledVector(out, R * (0.72 + r() * 0.26));
    const u = new V3(r() - 0.5, r() - 0.5, r() - 0.5).cross(out).normalize(), v = u.clone().cross(out).addScaledVector(out, r() - 0.5).normalize(), s = size * (0.8 + r() * 0.45); u.addScaledVector(out, (r() - 0.5) * 0.8).normalize();
    const n = c.clone().sub(mid).normalize().add(out).add(new V3(0, 0.35, 0)).normalize(), f = 0.55 + 0.75 * (c.y - lo) / (hi - lo); list.push({ o: c.clone().addScaledVector(u, -s / 2), u: u.multiplyScalar(s), v: v.multiplyScalar(s), n0: n, n1: n, c0: f, c1: f });
  }
  return cards(list);
}
export const tuft = () => cards([0, 1.05, 2.1].map(a => { const u = new V3(Math.cos(a), 0, Math.sin(a)), up = new V3(0, 1, 0); return { o: u.clone().multiplyScalar(-0.6).add(new V3(0, 0.42, 0)), u: u.multiplyScalar(1.2), v: up.clone().multiplyScalar(0.9), n0: up, n1: up, c0: 1, c1: 1 }; }));
export function palmHead(seed) { const r = dice(seed), list = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, e = 0.75 - (i % 4) * 0.42, L = 2.7 + r(), side = new V3(-Math.sin(a), 0, Math.cos(a)); let o = new V3(0, 0, 0), dir = e; for (let k = 0; k < 2; k++) { const d = new V3(Math.cos(a) * Math.cos(dir), Math.sin(dir), Math.sin(a) * Math.cos(dir)), n = new V3(d.x * 0.4, 1, d.z * 0.4).normalize(); if (!k) list.push({ o, u: d.clone().multiplyScalar(L), v: side.clone().multiplyScalar(1.3), n0: n, n1: n, c0: 0.8, c1: 1.15 }); dir -= 0.7; } } return cards(list); }

// Smooth the shading across a shape made of loose triangles.
export function smooth(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position; g.deleteAttribute('normal'); g.computeVertexNormals(); const n = g.attributes.normal, m = new Map(), key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || new V3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); m.set(k, v); }
  for (const v of m.values()) v.normalize(); for (let i = 0; i < p.count; i++) { const v = m.get(key(i)); n.setXYZ(i, v.x, v.y, v.z); } return g;
}
// A boulder: a ball cut by flat planes, then roughened.
export function boulder(seed, r = 1.5, detail = 5, squash = 0.75) {
  const q = dice(seed), g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, cuts = Array.from({ length: 11 }, () => { const n = new V3(q() - 0.5, q() - 0.35, q() - 0.5).normalize(); return [n, 0.62 + q() * 0.25]; }), v = new V3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); for (const [n, d] of cuts) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o * 0.88); } const k = 1 + (fbm(v.x * 2.6 + 40 + seed, v.y * 2.6 + v.z * 3.1 + 40, 3) - 0.45) * 0.3; p.setXYZ(i, v.x * r * k * 1.15, v.y * r * k * squash, v.z * r * k); }
  return smooth(g);
}
export const rocks = (seed, c) => merge([P(boulder(seed, 1.5, 3), c, [0, 0.55, 0]), P(boulder(seed + 3, 0.7, 1), c, [1.9, 0.2, 0.7]), P(boulder(seed + 5, 0.45, 1), c, [1.2, 0.12, 1.5])]);

// --- ground and stone, coloured from pictures laid on from above and from the sides
const rgb = c => { const k = new T.Color(c); return [k.r, k.g, k.b].map(v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))); };
// The same as `noise`, but it looks its random numbers up. A picture asks for the same few thousand over and over.
const SPAN = 64, GRID = Float64Array.from({ length: SPAN * SPAN }, (_, k) => hash(k % SPAN - 32, Math.floor(k / SPAN) - 32));
function gridNoise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), k = (j + 32) * SPAN + i + 32; return (GRID[k] * (1 - a) + GRID[k + 1] * a) * (1 - b) + (GRID[k + SPAN] * (1 - a) + GRID[k + SPAN + 1] * a) * b; }
export function grain(c, amount, more, size = 256) {
  return picture(size, size, (g, w, h) => {
    const im = g.createImageData(w, h), [r, G, b] = rgb(c), wrap = (x, y, f) => { const u = x / w, v = y / h, n = (p, q) => gridNoise(p * f, q * f); return (n(u, v) * (1 - u) + n(u - 1, v) * u) * (1 - v) + (n(u, v - 1) * (1 - u) + n(u - 1, v - 1) * u) * v; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = 1 + (wrap(x, y, 6) - 0.5) * amount * 1.4 + (wrap(x + 9, y, 24) - 0.5) * amount + (hash(x, y) - 0.5) * amount * 0.9, i = (y * w + x) * 4; im.data[i] = r * k; im.data[i + 1] = G * k; im.data[i + 2] = b * k; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); more?.(g, w, h);
  });
}
const wrapped = (g, w, h, x, y, f) => { for (const a of [0, -w, w]) for (const b of [0, -h, h]) if (x + a > -40 && x + a < w + 40 && y + b > -40 && y + b < h + 40) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
const MORE = {
  meadow: (g, w, h, r = dice(6)) => { for (let i = 0; i < 5200; i++) { const x = r() * w, y = r() * h, a = -HALF + (r() - 0.5) * 1.6, l = 4 + r() * 7; stroke(g, `hsla(${70 + r() * 34},${32 + r() * 22}%,${18 + r() * 30}%,.65)`, 1.1, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l); } for (let i = 0; i < 50; i++) { g.fillStyle = ['#f3efd8', '#f0d24a', '#e7e2f0'][i % 3]; g.fillRect(r() * w, r() * h, 1.8, 1.8); } },
  gravel: (g, w, h, r = dice(7)) => { for (let i = 0; i < 900; i++) { const s = 0.8 + r() ** 3 * 5, k = r(), x = r() * w, y = r() * h; wrapped(g, w, h, x, y, () => { g.fillStyle = 'rgba(70,38,18,.4)'; g.beginPath(); g.ellipse(s * 0.3, s * 0.4, s, s * 0.8, 0, 0, 7); g.fill(); g.fillStyle = `hsl(${22 + k * 12},${34 + k * 16}%,${46 + r() * 24}%)`; g.beginPath(); g.ellipse(0, 0, s, s * 0.75, k * 6, 0, 7); g.fill(); }); } g.strokeStyle = 'rgba(96,54,28,.25)'; for (let i = 0; i < 40; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += (r() - 0.5) * 34, y += (r() - 0.5) * 34); g.stroke(); } },
  drift: (g, w, h, r = dice(8)) => { for (let i = 0; i < 60; i++) { const y = r() * h, x = r() * w; g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(150,170,205,.16)'; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 8, x + 60, y + 8, x + 100, y); g.stroke(); } for (let i = 0; i < 260; i++) { g.fillStyle = '#ffffff'; g.fillRect(r() * w, r() * h, 1.2, 1.2); } },
  // Loose sand with wind ripples and bits of shell; and damp sand, patted flat in layers.
  sand: (g, w, h, r = dice(21)) => { for (let i = 0; i < 70; i++) { const y = r() * h, x = r() * w; g.strokeStyle = r() < 0.5 ? 'rgba(255,246,220,.28)' : 'rgba(150,105,55,.16)'; g.lineWidth = 1.5 + r() * 3; for (const d of [0, -w]) { g.beginPath(); g.moveTo(x + d, y); g.bezierCurveTo(x + d + 30, y - 7, x + d + 55, y + 7, x + d + 90, y); g.stroke(); } } for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.55 ? 'rgba(120,80,40,.3)' : 'rgba(255,250,235,.5)'; g.fillRect(r() * w, r() * h, 1.2, 1.2); } for (let i = 0; i < 22; i++) { g.fillStyle = ['#fff4e2', '#ffd9c2', '#e8d2b0'][i % 3]; g.beginPath(); g.ellipse(r() * w, r() * h, 2.2, 1.6, r() * 3, 0, 7); g.fill(); } },
  packed: (g, w, h, r = dice(22)) => { for (let i = 0; i < 9; i++) { const y = r() * h, t = 10 + r() * 24; g.fillStyle = `rgba(${i % 2 ? '150,104,54' : '255,238,206'},${0.05 + r() * 0.06})`; g.fillRect(0, y, w, t); } for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = 3 + r() * 9; wrapped(g, w, h, x, y, () => { g.fillStyle = r() < 0.5 ? 'rgba(140,96,48,.05)' : 'rgba(255,244,220,.07)'; g.beginPath(); g.ellipse(0, 0, s * 1.6, s, 0, 0, 7); g.fill(); }); } },
  slabs: (c, w, h, r = dice(2)) => { for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 26; c.fillStyle = `rgba(40,42,46,${0.05 + r() * 0.1})`; c.beginPath(); c.ellipse(x, y, s, s * 0.6, r() * 3, 0, 7); c.fill(); } c.strokeStyle = 'rgba(50,52,54,.5)'; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) c.lineTo(x += (r() - 0.5) * 30, y += (r() - 0.5) * 30); c.stroke(); } c.strokeStyle = '#4e5152'; c.lineWidth = 2.5; c.strokeRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.16)'; c.strokeRect(3, 3, w - 6, h - 6); },
  asphalt: (c, w, h, r = dice(12)) => { for (let i = 0; i < 2600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(210,214,225,.16)' : 'rgba(0,0,0,.3)'; c.fillRect(r() * w, r() * h, 1.4, 1.4); } for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h; c.strokeStyle = 'rgba(12,13,16,.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 30, y + r() * 30, x + 10, y + 50, x + 60 * r(), y + 70); c.stroke(); } },
  // Layered desert cliffs. Up the picture is up the cliff.
  strata: (g, w, h, r = dice(14)) => { const cs = ['#a8512d', '#c96f3f', '#8f4026', '#d99058', '#b85c33', '#e0a873', '#9c4a2a']; let y = 0; while (y < h) { const t = 5 + r() * 26, c = cs[Math.floor(r() * cs.length)]; g.fillStyle = c; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / w * Math.PI * 4 + y) * 2.4); for (let x = w; x >= 0; x -= 8) g.lineTo(x, y + t + Math.sin(x / w * Math.PI * 6 + y) * 2); g.fill(); g.globalAlpha = 0.5; stroke(g, '#5c2715', 1.4, 0, y + t, w, y + t); y += t; } g.globalAlpha = 1; for (let i = 0; i < 90; i++) { const x = r() * w, Y = r() * h, l = 12 + r() * 60; stroke(g, `rgba(60,22,10,${0.1 + r() * 0.3})`, 1 + r() * 2.4, x, Y, x + (r() - 0.5) * 8, Y + l); } },
  crag: (g, w, h, r = dice(15)) => { for (let i = 0; i < 150; i++) { const x = r() * w, y = r() * h, s = 8 + r() * 30, a = 0.5 + (r() - 0.5) * 0.5, k = r(); wrapped(g, w, h, x, y, () => { g.rotate(a); g.fillStyle = k < 0.5 ? `rgba(28,28,32,${0.08 + r() * 0.2})` : `rgba(235,232,222,${0.05 + r() * 0.17})`; g.beginPath(); g.moveTo(-s, 0); g.lineTo(-s * 0.2, -s * 0.35); g.lineTo(s, -s * 0.1); g.lineTo(s * 0.3, s * 0.32); g.fill(); }); } for (let i = 0; i < 34; i++) { let x = r() * w, y = r() * h; g.strokeStyle = 'rgba(20,20,24,.4)'; g.lineWidth = 0.8 + r() * 1.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += 4 + r() * 12, y += (r() - 0.25) * 22); g.stroke(); } },
};
const tex = (key, c, amount, more, size) => once(`tex-${key}`, () => grain(c, amount, MORE[more], size));
// up: laid on flat ground. side: laid on anything steep. `snow` whitens what is higher than that.
export function earth(key, { up, side, scale = 9, tall = 26, steep = 0.72, snow = 1e4, rough = 0.95, metal = 0, bump = 1, cap = '#f1f5fa' }) {
  return once(`earth-${key}`, () => {
    const m = new T.MeshStandardMaterial({ map: tex(key + '-up', ...up), vertexColors: true, roughness: rough, metalness: metal }), s2 = tex(key + '-side', ...side);
    m.onBeforeCompile = s => {
      s.uniforms.sideMap = { value: s2 }; s.uniforms.cap = { value: new T.Color(cap) };
      s.vertexShader = 'varying vec3 vP,vG;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        {vec4 q=vec4(transformed,1.);vec3 n=objectNormal;
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
        #endif
        vP=(modelMatrix*q).xyz;vG=normalize(mat3(modelMatrix)*n);}`);
      s.fragmentShader = 'varying vec3 vP,vG;uniform sampler2D sideMap;uniform vec3 cap;float earthH;vec2 earthD;\n' + s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nfloat earthL(vec2 u){return dot(texture2D(map,u).rgb,vec3(.33));}').replace('#include <map_fragment>', `
        #ifdef PLAIN
        {float k=smoothstep(${(steep + 0.1).toFixed(2)},${(steep - 0.08).toFixed(2)},normalize(vG).y);vec3 a=texture2D(map,vP.xz/${(scale * 1.6).toFixed(1)}).rgb*vColor.rgb,b=texture2D(sideMap,vec2(vP.x+vP.z,vP.y)/${tall.toFixed(1)}).rgb*1.05;
        vec3 c=mix(a,b,k);c=mix(c,cap,smoothstep(${snow.toFixed(1)},${(snow + 16).toFixed(1)},vP.y+9.)*smoothstep(.5,.72,normalize(vG).y));diffuseColor.rgb*=c;}
        #else
        {vec3 n=normalize(vG),w=pow(abs(n),vec3(3.));vec2 u=vP.xz/${scale.toFixed(1)};
        vec3 a=texture2D(map,u).rgb,big=texture2D(map,u*.137+.3).rgb,mid=texture2D(map,u.yx*.43).rgb;float l=dot(big,vec3(.33)),e=dot(texture2D(map,vec2(.5),9.).rgb,vec3(.33))+.001;
        a=mix(a,mid,.35)*clamp(l/e*.9+.1,.55,1.6);
        vec2 sv=vec2(1./${(tall * 0.9).toFixed(1)},1./${tall.toFixed(1)});vec3 b=(texture2D(sideMap,vP.zy*sv).rgb*w.x+texture2D(sideMap,vP.xy*sv+.37).rgb*w.z)/(w.x+w.z+.001);b*=.55+.9*dot(texture2D(sideMap,vec2(vP.x+vP.z,vP.y)*sv*4.3).rgb,vec3(.4));
        float k=smoothstep(${(steep + 0.1).toFixed(2)},${(steep - 0.08).toFixed(2)},n.y+(dot(a,vec3(.33))-.3)*.25);
        vec3 c=mix(a*vColor.rgb,b,k);float s=smoothstep(${snow.toFixed(1)},${(snow + 16).toFixed(1)},vP.y+l*26.)*smoothstep(.5,.72,n.y);c=mix(c,cap,s);
        earthH=dot(b,vec3(.33))*k;{float o=dot(texture2D(map,u).rgb,vec3(.33));earthD=vec2(earthL(u+dFdx(u))-o,earthL(u+dFdy(u))-o)*(1.-k);}diffuseColor.rgb*=c;}
        #endif`).replace('#include <color_fragment>', '').replace('#include <normal_fragment_maps>', `
        #ifndef PLAIN
        {vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);vec2 h=(vec2(dFdx(earthH),dFdy(earthH))+earthD)*${(bump * 0.55).toFixed(2)}*smoothstep(60.,6.,length(p));normal=normalize(abs(d)*normal-sign(d)*(h.x*r1+h.y*r2));}
        #endif`);
    };
    m.customProgramCacheKey = () => 'earth' + key; return m;
  });
}

// Soft glows round lamps, all in one draw. Each is [x, y, z, size, colour].
export function halos(list, flat = false) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), a = new Float32Array(list.length * 4), c = new Float32Array(list.length * 3), C = new T.Color(); g.index = q.index; g.setAttribute('position', q.attributes.position);
  list.forEach(([x, y, z, s, k], i) => { a.set([x, y, z, s], i * 4); C.set(k); c.set([C.r, C.g, C.b], i * 3); }); g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('c', new T.InstancedBufferAttribute(c, 3)); g.instanceCount = list.length;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { linear }, vertexShader: `attribute vec4 a;attribute vec3 c;varying vec2 u;varying vec3 k;varying float f;void main(){u=position.xy*2.;k=c;vec4 p=viewMatrix*vec4(a.xyz${flat ? '+vec3(position.x,0.,-position.y)*a.w' : ''},1.);${flat ? '' : 'p.xy+=position.xy*a.w;'}f=exp(p.z*.006);gl_Position=projectionMatrix*p;}`, fragmentShader: `uniform float linear;varying vec2 u;varying vec3 k;varying float f;void main(){float r=max(0.,1.-length(u));gl_FragColor=vec4(k*f*(${flat ? 'r*r*.55' : 'r*r*r*.7+pow(r,12.)*.8'})*(1.+linear*${flat ? '.1' : '.9'}),1.);}` }));
  m.frustumCulled = false; m.renderOrder = 3; if (flat) { m.material.side = T.DoubleSide; m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; } return m;
}
// Low cloud hanging in front of hills. Each is [x, y, z, width].
export function mist(list, colour) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), a = new Float32Array(list.length * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); list.forEach((l, i) => a.set(l, i * 4)); g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = list.length;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(colour) }, wind }, vertexShader: 'attribute vec4 a;uniform float wind;varying vec2 u;varying float s;void main(){u=position.xy*2.;s=a.x*.13;vec4 p=viewMatrix*vec4(a.xyz+vec3(sin(wind*.05+s)*9.,0.,0.),1.);p.xy+=position.xy*a.w*vec2(1.,.22);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float wind;varying vec2 u;varying float s;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float r=max(0.,1.-length(u));float k=n(u*vec2(4.,1.6)+s+wind*.04)*.65+n(u*vec2(9.,3.)+s)*.35;gl_FragColor=vec4(c,smoothstep(.1,.75,r*(.55+k))*.5);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 2; return m;
}
// Soft dark patches where things meet the ground.
export function shades(list) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), a = new Float32Array(list.length * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); list.forEach((l, i) => a.set(l, i * 4)); g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = list.length;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec4 a;varying vec2 u;varying float f;void main(){u=position.xy*2.;vec4 p=viewMatrix*vec4(a.xyz+vec3(position.x,0.,-position.y)*a.w,1.);f=smoothstep(-170.,-60.,p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying float f;void main(){float r=max(0.,1.-length(u));gl_FragColor=vec4(.02,.03,.03,r*r*(3.-2.*r)*.6*f);}' })); m.frustumCulled = false; m.renderOrder = 1; return m;
}
