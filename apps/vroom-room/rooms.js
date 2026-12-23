// The five rooms: their light, walls and floor, and the giant things standing about in them.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, slab, star, lathe, picture } from './shapes.js';

const HALF = Math.PI / 2;
const cone = (r, h, n = 16) => new T.ConeGeometry(r, h, n);
const dome = (r, a = HALF) => new T.SphereGeometry(r, 22, 12, 0, Math.PI * 2, 0, a);
const eyes = (x, y, z, r = 0.12, gap = 0.4) => [-gap, gap].map(k => P(ball(r, 10), '#26262e', [x + k, y, z]));

// Everything stands on y = 0 and faces +z.
const PROPS = {
  // bedroom
  blocks: () => merge([P(box(2.6, 2.6, 2.6, 0.2), '#ff6b57', [0, 1.3, 0]), P(box(2.6, 2.6, 2.6, 0.2), '#ffd047', [2.9, 1.3, 0.3], [0, 0.2, 0]), P(box(2.6, 2.6, 2.6, 0.2), '#4fb8e8', [1.4, 3.92, 0.1], [0, -0.15, 0]),
    P(star(0.85, 0.12), '#fff', [0, 1.3, 1.32]), P(ring(0.6, 0.16), '#fff', [2.95, 1.3, 1.6], [0, 0.2, 0]), P(slab([[-0.75, -0.6], [0.75, -0.6], [0, 0.75]], 0.12, 0.1, 0.04), '#fff', [1.2, 3.9, 1.42], [0, -0.15, 0])]),
  books: () => merge(['#e2574c', '#3f8fd2', '#f3b53a', '#58b368', '#8a66cc'].flatMap((c, i) => { const w = 7.5 - i * 0.6, t = [0.04, -0.12, 0.16, -0.05, 0.22][i]; return [P(box(w, 1.1, 5, 0.1), c, [0, 0.56 + i * 1.12, 0], [0, t, 0]), P(box(w - 0.3, 0.8, 5, 0.03), '#fff8e6', [0.25, 0.56 + i * 1.12, 0.06], [0, t, 0])]; })),
  pencil: () => merge([P(tube(0.5, 0.5, 9, 6), '#ffc42e', [0, 5.6, 0]), P(tube(0.5, 0.05, 1.5, 6), '#f4d9b0', [0, 0.75, 0]), P(tube(0.18, 0.02, 0.5, 6), '#3a3a46', [0, 0.25, 0]), P(tube(0.53, 0.53, 0.6), '#c9d2dc', [0, 10.3, 0]), P(tube(0.5, 0.5, 0.8), '#ff8fa5', [0, 10.9, 0])]).translate(0, 0, 0),
  teddy: () => merge([P(ball(2.4, 24), '#c98a4b', [0, 2.3, 0], [0, 0, 0], [1, 1.05, 0.9]), P(ball(1.5, 20), '#ecc48f', [0, 2.2, 1.15], [0, 0, 0], [1, 1.1, 0.75]), P(ball(1.75, 24), '#c98a4b', [0, 5.4, 0.2]), P(ball(0.8, 16), '#ecc48f', [0, 5.0, 1.65]), P(ball(0.24, 10), '#3b2a22', [0, 5.3, 2.4]), ...eyes(0, 5.8, 1.75, 0.19, 0.62),
    ...[1, -1].flatMap(k => [P(ball(0.65), '#c98a4b', [k * 1.35, 6.7, 0]), P(ball(0.4), '#ecc48f', [k * 1.38, 6.72, 0.35]), P(ball(0.85), '#c98a4b', [k * 2.3, 3.2, 0.7], [0, 0, k * 0.5], [0.8, 1.6, 0.8]), P(ball(1), '#c98a4b', [k * 1.6, 0.9, 1.8], [0, 0, 0], [0.9, 0.9, 1.4]), P(ball(0.6), '#ecc48f', [k * 1.6, 0.95, 3.0], [0, 0, 0], [1, 1, 0.4])]),
    P(slab([[-0.9, -0.45], [0, -0.12], [0.9, -0.45], [0.9, 0.45], [0, 0.12], [-0.9, 0.45]], 0.3, 0.1), '#e2453c', [0, 3.95, 1.7])]),
  rings: () => merge([P(tube(0.45, 0.45, 6), '#f6e3c0', [0, 3, 0]), P(ball(0.7), '#ff5e57', [0, 6.2, 0]), ...['#ff5e57', '#ff9f38', '#ffd93d', '#5fc26a', '#45a9e6'].reverse().map((c, i) => P(ring(1.9 - i * 0.24, 0.56), c, [0, 0.56 + i * 1.02, 0], [HALF, 0, 0]))]),
  beach: () => merge([0, 1, 2, 3, 4, 5].map(i => P(new T.SphereGeometry(2.3, 6, 18, i * Math.PI / 3, Math.PI / 3), ['#ff5e57', '#fff', '#ffd93d', '#fff', '#45a9e6', '#fff'][i], [0, 2.3, 0], [0.5, 0, 0.5]))),
  bed: () => merge([P(box(24, 3.4, 13, 0.5), '#f7f3ff', [0, 4.4, 0]), P(box(16, 3.9, 13.4, 0.8), '#6c8ef0', [4.2, 4.5, 0]), P(box(3, 3.92, 13.5, 0.8), '#fff', [-3.4, 4.6, 0]), P(box(5.4, 1.8, 8.5, 0.9), '#fff', [-8.6, 6.6, 0]), P(box(1.2, 13, 14, 0.5), '#d99a5b', [-12.4, 6.5, 0]), P(box(1.2, 8, 14, 0.5), '#d99a5b', [12.4, 4, 0]), P(box(24, 1.2, 13.4, 0.2), '#d99a5b', [0, 2.6, 0])]),
  rocket: () => merge([P(lathe([[0.01, 9], [0.7, 8], [1.35, 6], [1.55, 4], [1.2, 1.4], [0.01, 1.3]]), '#f7f7fb'), P(lathe([[0.01, 9.05], [0.72, 8], [1.12, 7], [0.01, 7]]), '#ff5148'), P(ring(0.62, 0.16), '#ff5148', [0, 5, 1.38]), P(ball(0.6), '#8ed3f4', [0, 5, 1.1], [0, 0, 0], [1, 1, 0.6]), ...[0, 1, 2].map(i => P(slab([[1, 1.6], [2.5, 0], [2.4, 1.6], [1.3, 3.6]], 0.3, 0.2), '#ff5148', [0, 0, 0], [0, i * 2.094 + 0.5, 0]))]),
  // garden
  flower: c => merge([P(tube(0.16, 0.2, 7), '#4e9c45', [0, 3.5, 0]), ...[0, 1, 2, 3, 4, 5, 6].map(i => P(ball(0.85, 12), c, [Math.sin(i * 0.8976) * 1.25, 7 + Math.cos(i * 0.8976) * 1.25, 0.2], [0, 0, -i * 0.8976], [0.75, 1.1, 0.35])), P(ball(0.8), '#ffd23f', [0, 7, 0.35], [0, 0, 0], [1, 1, 0.6]), P(ball(1, 12), '#63b552', [0.9, 2.2, 0], [0, 0, -0.7], [0.4, 1.5, 0.2]), P(ball(1, 12), '#63b552', [-0.9, 3.2, 0], [0, 0, 0.7], [0.4, 1.5, 0.2])]),
  toadstool: () => merge([P(lathe([[0.01, 0], [1.1, 0], [0.8, 1.4], [0.75, 3], [0.01, 3]]), '#fff4e0'), P(dome(2.7), '#ee4237', [0, 2.7, 0], [0, 0, 0], [1, 0.82, 1]), P(tube(2.68, 1, 0.3), '#ffe9cc', [0, 2.6, 0]), ...[[0, 4.65, 1.2, 0.5], [1.5, 4.1, 1.2, 0.42], [-1.4, 4.2, 1.2, 0.46], [0.5, 3.5, 2.45, 0.36], [-0.9, 3.4, 2.35, 0.3], [2.3, 3.4, 0.9, 0.34], [-2.3, 3.5, 0.7, 0.34]].map(([x, y, z, r]) => P(ball(r, 12), '#fff', [x, y, z], [0, 0, 0], [1, 1, 0.55]))]),
  grass: () => merge(Array.from({ length: 11 }, (_, i) => P(cone(0.24, 2.6 + (i * 7 % 5) * 0.55, 5), ['#5cb84a', '#74c957', '#489e40'][i % 3], [(i - 5) * 0.42, 1.4, (i * 5 % 3 - 1) * 0.5], [0, 0, (5 - i) * 0.07]))),
  snail: () => merge([P(ball(1, 16), '#f2c48d', [0.3, 0.6, 0], [0, 0, 0], [2.8, 0.62, 0.9]), P(ball(0.85), '#f2c48d', [2.7, 1.5, 0], [0, 0, 0], [0.9, 1.35, 0.85]), P(ball(2), '#e07b4c', [-0.3, 2.6, 0], [0, 0, 0], [1, 1, 0.65]), P(ring(1.25, 0.24), '#f6b182', [-0.3, 2.6, 0.95]), P(ring(0.6, 0.22), '#f6b182', [-0.15, 2.5, 1.22]),
    ...[0.35, -0.35].flatMap(z => [P(tube(0.09, 0.11, 1.3), '#f2c48d', [3.0, 2.9, z], [0, 0, -0.2]), P(ball(0.27), '#fff', [3.15, 3.6, z]), P(ball(0.14, 10), '#26262e', [3.3, 3.64, z + 0.14])])]),
  can: () => merge([P(tube(2, 2.3, 4.6, 26), '#35a7a0', [0, 2.3, 0]), P(ring(2, 0.16), '#58c9c0', [0, 4.6, 0], [HALF, 0, 0]), P(tube(0.35, 0.55, 5.6), '#35a7a0', [3.3, 3.6, 0], [0, 0, -0.8]), P(tube(1.05, 0.4, 0.8), '#ffd23f', [5.4, 5.6, 0], [0, 0, -0.8]), P(ring(1.9, 0.26, 20, Math.PI), '#ffd23f', [-1.9, 2.6, 0], [0, 0, HALF])]),
  pot: () => merge([P(tube(2, 1.4, 3), '#d9774a', [0, 1.5, 0]), P(tube(2.25, 2.25, 0.8), '#e78a5b', [0, 3.1, 0]), P(tube(1.9, 1.9, 0.1), '#5c3b2a', [0, 3.5, 0]), ...[[-0.9, 5, 0], [0.9, 5.2, 0.3], [0, 6.2, -0.2]].flatMap(([x, y, z], i) => [P(tube(0.12, 0.12, y - 3), '#4e9c45', [x * 0.7, (y + 3) / 2, z], [0, 0, -x * 0.3]), P(ball(0.95, 14), ['#ff7fb2', '#ffd23f', '#a77bea'][i], [x, y, z]), P(ball(0.4, 10), '#fff6d8', [x, y + 0.1, z + 0.75])])]),
  ladybird: () => merge([P(dome(1.9), '#ef4136', [0, 0.5, 0], [0, 0, 0], [1.15, 0.95, 1]), P(ball(0.95), '#2a2a33', [1.95, 1, 0]), P(box(3.6, 0.1, 0.12, 0.04), '#2a2a33', [-0.1, 2.3, 0], [0, 0, 0]), ...[[0.7, 1.95, 1], [-0.7, 1.95, 1], [0, 1.3, 1.68], [1.2, 1.1, 1.4], [-1.3, 1.1, 1.35]].map(([x, y, z]) => P(ball(0.34, 10), '#2a2a33', [x, y, z])), ...[0.4, -0.4].map(z => P(ball(0.24, 10), '#fff', [2.6, 1.35, z]))]),
  bush: () => merge([[0, 3, 0, 3.6], [-3.4, 2, 0.4, 2.7], [3.3, 2.2, 0.2, 2.8], [1, 4.6, -0.6, 2.6]].map(([x, y, z, r], i) => P(new T.SphereGeometry(r, 14, 10), ['#4fa64a', '#5cb653', '#459842', '#6ac25c'][i], [x, y, z]))),
  // kitchen
  mug: c => merge([P(lathe([[0.01, 0], [1.9, 0], [2, 0.3], [2, 4.4], [1.75, 4.4], [1.7, 3.6], [0.01, 3.6]], 28), c), P(ring(1.25, 0.32), c, [2.2, 2.2, 0]), P(tube(1.72, 1.72, 0.1), '#8a5a3a', [0, 3.8, 0]), P(star(0.95, 0.2), '#fff', [0, 2.2, 1.95])]),
  cereal: () => merge([P(box(5.6, 8.6, 2, 0.12), '#ff8b2b', [0, 4.3, 0]), P(box(5.2, 2, 2.06, 0.1), '#e2432f', [0, 7.2, 0]), P(ball(1.9, 20), '#fff', [0, 3.2, 1], [0, 0, 0], [1, 0.75, 0.2]), ...[[-0.8, 3.6], [0.2, 3.9], [0.9, 3.3], [-0.2, 3.1], [-1.1, 2.8], [0.6, 2.6]].map(([x, y], i) => P(ring(0.3, 0.14), ['#ffd23f', '#ff6a8a', '#59c26b'][i % 3], [x, y, 1.45])), P(star(0.7, 0.2), '#ffd23f', [-1.5, 7.2, 1.05]), P(star(0.7, 0.2), '#ffd23f', [1.5, 7.2, 1.05]), P(star(0.8, 0.2), '#fff', [0, 7.2, 1.05])]),
  apple: () => merge([P(lathe([[0.01, 0.35], [0.8, 0], [1.9, 0.9], [2.2, 2.2], [1.7, 3.5], [0.8, 3.75], [0.01, 3.2]], 26), '#e5392f'), P(tube(0.09, 0.13, 1.2, 8), '#6b4327', [0.1, 3.9, 0], [0, 0, -0.2]), P(ball(0.7, 12), '#63b552', [0.8, 4.3, 0], [0, 0, 0.5], [1.2, 0.5, 0.25])]),
  jam: () => merge([P(lathe([[0.01, 0], [1.9, 0], [2.1, 0.4], [2.1, 3.6], [1.6, 4.2], [0.01, 4.2]], 26), '#c22745'), P(tube(1.9, 1.9, 0.9), '#fff', [0, 4.6, 0]), P(tube(1.95, 1.95, 0.25), '#e2432f', [0, 4.5, 0]), P(box(2.7, 1.9, 0.3, 0.1), '#fff6de', [0, 2, 1.98]), P(ball(0.5, 12), '#e2432f', [-0.35, 1.9, 2.1], [0, 0, 0], [1, 1, 0.3]), P(ball(0.5, 12), '#e2432f', [0.4, 2.1, 2.1], [0, 0, 0], [1, 1, 0.3])]),
  cupcake: c => merge([P(tube(2, 1.4, 2.2, 14), '#4fb8e8', [0, 1.1, 0]), P(ball(2.1), c, [0, 2.7, 0], [0, 0, 0], [1, 0.55, 1]), P(ball(1.6), c, [0, 3.7, 0], [0, 0, 0], [1, 0.6, 1]), P(ball(1), c, [0, 4.6, 0], [0, 0, 0], [1, 0.75, 1]), P(ball(0.5, 12), '#e2263c', [0, 5.6, 0]), ...Array.from({ length: 16 }, (_, i) => P(box(0.34, 0.12, 0.12, 0.05), ['#ffd23f', '#5fc26a', '#fff', '#a77bea'][i % 4], [Math.cos(i * 2.4) * (1.9 - i * 0.05), 3 + i * 0.09, Math.sin(i * 2.4) * (1.9 - i * 0.05)], [i, i * 2, 0]))]),
  toaster: () => merge([P(slab([[-3.4, 0.5], [3.4, 0.5], [3.4, 4.6], [-3.4, 4.6]], 3.6, 1.1, 0.4), '#69c7c0'), P(box(6.2, 0.6, 3.2, 0.2), '#3b4252', [0, 0.3, 0]), ...[0.7, -0.7].flatMap(z => [P(box(4.4, 0.1, 0.7, 0.04), '#2d3340', [0, 4.66, z]), P(slab([[-1.8, 0], [1.8, 0], [1.9, 2.4], [1.3, 3], [-1.3, 3], [-1.9, 2.4]], 0.5, 0.4, 0.1), '#e7b06a', [0, 3.4, z])]), P(box(0.4, 0.5, 1, 0.1), '#ff6a4d', [3.6, 3.2, 0]), P(tube(0.4, 0.4, 0.3), '#ff6a4d', [2, 1.6, 1.85], [HALF, 0, 0]), ...eyes(-0.6, 2.8, 1.8, 0.26, 0.9)]),
  shaker: c => merge([P(lathe([[0.01, 0], [1.5, 0], [1.6, 0.3], [1.15, 4], [0.01, 4]], 10), c), P(dome(1.2), '#cfd6de', [0, 4, 0]), P(tube(1.24, 1.24, 0.5), '#cfd6de', [0, 3.9, 0]), ...[0, 1, 2, 3, 4].map(i => P(ball(0.12, 8), '#59616e', [Math.cos(i * 1.257) * 0.55, 5.04, Math.sin(i * 1.257) * 0.55]))]),
  // bathroom
  duck: () => merge([P(ball(2.2, 22), '#ffcf28', [0, 1.3, 0], [0, 0, 0], [1.3, 0.85, 0.95]), P(ball(1.5, 20), '#ffcf28', [1.5, 3.7, 0]), P(cone(0.8, 1.5), '#ffcf28', [-2.9, 2.3, 0], [0, 0, 0.9], [1, 1, 0.8]), P(ball(0.6), '#ff8420', [3.1, 3.5, 0], [0, 0, 0], [1, 0.4, 1]), ...[1, -1].flatMap(k => [P(ball(0.26, 10), '#26262e', [2.3, 4.2, k * 1.1]), P(ball(0.09, 8), '#fff', [2.4, 4.3, k * 1.32]), P(ball(1, 14), '#f5bd12', [-0.4, 1.8, k * 1.8], [0, 0, 0.35], [1.3, 0.75, 0.35])])]),
  shampoo: c => merge([P(box(3.4, 6.6, 2.2, 0.9), c, [0, 3.3, 0]), P(tube(0.7, 0.7, 0.9), '#fff', [0, 6.9, 0]), P(box(1.9, 0.6, 1.1, 0.25), '#fff', [0.5, 7.7, 0]), P(box(2.6, 2.8, 0.2, 0.2), '#fff', [0, 3.2, 1.05]), P(ball(0.6, 14), c, [-0.35, 3.4, 1.15], [0, 0, 0], [1, 1, 0.2]), P(ball(0.38, 14), c, [0.55, 2.7, 1.15], [0, 0, 0], [1, 1, 0.2]), P(ball(0.25, 14), c, [0.5, 3.8, 1.15], [0, 0, 0], [1, 1, 0.2])]),
  boat: () => merge([P(slab([[-3.4, 1.9], [-2.7, 0], [2.4, 0], [3.8, 1.9]], 2.8, 0.4, 0.2), '#ef4b3f'), P(box(6.2, 0.3, 2.9, 0.1), '#fff', [0.1, 1.95, 0]), P(box(2.8, 1.6, 1.8, 0.2), '#fff', [-0.6, 2.9, 0]), P(box(1.9, 1, 1.5, 0.2), '#38a3e8', [-0.7, 4.1, 0]), P(tube(0.42, 0.42, 1.6), '#ffd23f', [-0.9, 5.2, 0]), ...[-1.3, -0.5, 0.3].map(x => P(tube(0.28, 0.28, 0.1), '#38a3e8', [x, 2.9, 0.92], [HALF, 0, 0]))]),
  brush: c => merge([P(tube(1.7, 1.5, 3.8, 24), '#fff', [0, 1.9, 0]), P(tube(1.74, 1.74, 0.5), '#8fd8f2', [0, 2.6, 0]), P(box(0.55, 8, 0.45, 0.2), c, [0.5, 5.2, 0], [0, 0, -0.16]), P(box(0.9, 2, 0.6, 0.2), c, [1.35, 9.8, 0], [0, 0, -0.16]), P(box(0.6, 1.8, 0.7, 0.08), '#fff', [0.75, 9.95, 0], [0, 0, -0.16]), P(box(0.55, 7, 0.45, 0.2), '#59c26b', [-0.6, 4.7, 0.3], [0, 0, 0.18])]),
  soap: () => merge([P(box(5, 1.6, 3.2, 0.7), '#ff9fc4', [0, 1.6, 0]), P(slab([[-3, 0.9], [-2.4, 0], [2.4, 0], [3, 0.9]], 4, 0.3, 0.2), '#fff'), ...[[-1.8, 2.7, 0.8, 0.7], [-0.9, 2.8, 1.1, 0.9], [0.3, 2.7, 1, 0.65], [1.5, 2.6, 1.1, 0.8], [-0.3, 3.4, 0.6, 0.6]].map(([x, y, z, r]) => P(ball(r, 14), '#fff', [x, y, z]))]),
  foam: () => merge([[0, 0.6, 0, 1.6], [1.8, 0.4, 0.4, 1.2], [-1.7, 0.3, 0.3, 1.3], [0.7, 1.6, -0.2, 1], [-0.8, 0.5, 1.4, 1], [2.9, 0.2, -0.2, 0.8]].map(([x, y, z, r]) => P(ball(r, 14), '#fff', [x, y, z]))),
  // lounge
  gift: c => merge([P(box(4, 3.4, 4, 0.12), c[0], [0, 1.7, 0]), P(box(4.2, 0.8, 4.2, 0.12), c[0], [0, 3.4, 0]), P(box(0.7, 3.86, 4.24, 0.03), c[1], [0, 1.93, 0]), P(box(4.24, 3.86, 0.7, 0.03), c[1], [0, 1.93, 0]), ...[1, -1].map(k => P(ring(0.65, 0.2, 16), c[1], [k * 0.75, 4.35, 0], [0, 0, 0], [1.2, 0.8, 1])), P(ball(0.35, 12), c[1], [0, 4.1, 0])]),
  tree: () => merge([P(tube(1, 1.2, 3), '#7a4a2b', [0, 1.5, 0]), P(tube(2.6, 2.1, 2.2), '#e2453c', [0, 1.1, 0]), ...[[6.6, 7, 5.6], [5.4, 6.4, 9.2], [4.2, 5.6, 12.6], [2.8, 4.8, 15.8]].map(([r, h, y], i) => P(cone(r, h, 14), i % 2 ? '#2f8a4c' : '#287a43', [0, y, 0], [0, i, 0])), P(star(1.5, 0.5, 0.15), '#ffd84a', [0, 19, 0]),
    ...Array.from({ length: 34 }, (_, i) => { const t = i / 34, y = 3.6 + t * 12.6, r = 5.9 - t * 4.6, a = i * 2.4; return P(ball(0.44, 12), ['#ff5148', '#ffd23f', '#5cb8f2', '#ff9ad0'][i % 4], [Math.cos(a) * r, y, Math.sin(a) * r]); })]),
  bauble: c => merge([P(ball(2.1, 24), c, [0, 2.1, 0]), P(tube(0.5, 0.5, 0.6), '#ffd84a', [0, 4.3, 0]), P(ring(0.35, 0.1), '#ffd84a', [0, 4.9, 0]), P(tube(2.12, 2.12, 0.5, 28), '#fff', [0, 2.1, 0])]),
  cane: () => merge([...Array.from({ length: 12 }, (_, i) => P(tube(0.5, 0.5, 0.62), i % 2 ? '#fff' : '#ec3b40', [0, 0.3 + i * 0.6, 0])), ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI; return P(ring(1.3, 0.5, 5, Math.PI / 8 + 0.02), i % 2 ? '#fff' : '#ec3b40', [1.3, 7.2, 0], [0, 0, a]); })]),
  ginger: () => merge([P(slab([[-1.1, 0], [-0.3, 0], [0, 1.2], [0.3, 0], [1.1, 0], [1.05, 2.4], [2.4, 2.9], [2.3, 3.8], [0.9, 3.8], [-0.9, 3.8], [-2.3, 3.8], [-2.4, 2.9], [-1.05, 2.4]], 0.7, 0.4, 0.15), '#c77f43'), P(tube(1.35, 1.35, 0.7, 24), '#c77f43', [0, 5, 0], [HALF, 0, 0]), ...eyes(0, 5.25, 0.38, 0.16, 0.45), P(ring(0.55, 0.09, 14, Math.PI), '#fff', [0, 4.95, 0.38], [0, 0, Math.PI]), ...[3.3, 2.6, 1.9].map((y, i) => P(ball(0.22, 10), ['#ec3b40', '#59c26b', '#ec3b40'][i], [0, y, 0.42])), ...[1.9, -1.9].map(x => P(box(0.2, 0.9, 0.1, 0.05), '#fff', [x, 3.35, 0.36]))]),
  fire: () => merge([P(box(17, 13, 3, 0.2), '#b5533f', [0, 6.5, 0]), ...Array.from({ length: 40 }, (_, i) => P(box(2, 0.8, 0.12, 0.05), ['#c9654d', '#a84a38', '#bd5a45'][i % 3], [-7.2 + (i % 8) * 2.1 + (i >> 3) % 2 * 0.5, 1.4 + (i >> 3) * 2.4, 1.5])), P(box(9, 8, 0.3, 0.1), '#2c1d1c', [0, 4, 1.55]), P(box(19, 1.2, 4.4, 0.2), '#fff4e2', [0, 13.4, 0.4]), ...[[-1.8, 2.6, '#ff8a1c'], [1.7, 3, '#ff8a1c'], [0, 4.2, '#ffb627'], [-0.7, 2, '#ffe37a'], [0.8, 1.8, '#ffe37a']].map(([x, h, c]) => P(cone(1.1, h, 10), c, [x, h / 2 + 0.7, 1.9], [0, 0, 0], [1, 1, 0.35])), P(tube(0.45, 0.45, 5), '#6b4327', [0, 0.6, 2.2], [0, 0, HALF]),
    ...[-6, -2, 2, 6].map((x, i) => P(slab([[-0.7, 0], [0.7, 0], [0.7, -2], [1.6, -2.5], [1.5, -3.4], [-0.7, -3.4]], 0.6, 0.35, 0.15), ['#e2453c', '#3f9c58'][i % 2], [x, 12.6, 2.6])), ...[-6, -2, 2, 6].map(x => P(box(1.7, 0.7, 0.8, 0.2), '#fff', [x, 12.5, 2.6]))]),
};
const glow = (list, size = 0.35) => merge(list.map(([x, y, z, c]) => P(ball(size, 8), c, [x, y, z])));

const speck = (g, w, h, n, colours, r) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[i % colours.length]; g.beginPath(); g.ellipse((i * 97.3) % w, (i * 57.7) % h, r, r * 0.8, i, 0, 7); g.fill(); } };
const boards = (a, b, line) => picture(512, 512, (g, w, h) => {
  for (let i = 0; i < 6; i++) for (let j = -1; j < 2; j++) { const y = i * h / 6, x = j * 340 + (i * 131) % 340; g.fillStyle = (i * 3 + j) % 3 ? a : b; g.fillRect(x, y, 338, h / 6 - 3); g.strokeStyle = line; g.lineWidth = 2; g.globalAlpha = 0.25; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + 10, y + k * 20); g.bezierCurveTo(x + 100, y + k * 20 - 8, x + 220, y + k * 20 + 9, x + 328, y + k * 20); g.stroke(); } g.globalAlpha = 1; }
}, 26, 5);

export const ROOMS = {
  bedroom: {
    icon: '#6c8ef0', sky: '#cfe3ff', sun: '#fff1d6', sunK: 2.6, sky2: '#dce9ff', ground: '#c79a6a', amb: 1.1, floorRough: 0.6,
    track: ['#ff7a1a', '#ff9a3d', '#ffd9a8'], support: 'block', tints: ['#ff6b57', '#ffd047', '#4fb8e8', '#62c26b', '#a77bea'], bouncer: ['#ff5fa2', '#fff'],
    floor: () => boards('#dba873', '#d29c66', '#8a5a30'),
    wall: () => picture(512, 512, (g, w, h) => { g.fillStyle = '#8fc1ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ccaf2'; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, h); g.fillStyle = '#fff'; [[90, 130, 1], [350, 330, 1.2], [340, 80, 0.7], [100, 400, 0.8]].forEach(([x, y, s]) => { for (const [a, b, r] of [[0, 0, 26], [28, 6, 20], [-28, 6, 20], [10, -14, 20]]) { g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fill(); } }); }, 14, 2.2),
    big: ['bed', 'books', 'teddy', 'rocket'], mid: ['blocks', 'rings', 'beach', 'pencil', 'teddy', 'books'], low: ['blocks', 'beach', 'rings'],
  },
  garden: {
    icon: '#4fae4a', outside: true, sky: '#9edbff', sun: '#fff3cf', sunK: 3, sky2: '#cdeeff', ground: '#6fae50', amb: 1.2, floorRough: 1,
    track: ['#e8402f', '#ff6a50', '#ffd6cc'], support: 'log', tints: ['#b98254', '#a8734a', '#c79264'], bouncer: ['#ee4237', '#fff'],
    floor: () => picture(512, 512, (g, w, h) => { g.fillStyle = '#6fc24e'; g.fillRect(0, 0, w, h); speck(g, w, h, 260, ['#7acb58', '#65b747', '#84d361', '#5fae43'], 16); speck(g, w, h, 26, ['#fff', '#ffe15c'], 4); }, 24, 5),
    big: ['bush', 'bush', 'can', ['flower', '#ffd23f']], mid: [['flower', '#ff7fb2'], 'toadstool', 'pot', ['flower', '#fff'], 'snail', ['flower', '#a77bea'], 'can', 'grass'], low: ['ladybird', 'grass', 'toadstool', 'snail', 'grass'],
  },
  kitchen: {
    icon: '#ffb52e', sky: '#fff0d2', sun: '#fff4dd', sunK: 2.6, sky2: '#fff6e6', ground: '#d8b48c', amb: 1.15, floorRough: 0.35,
    track: ['#1f9bd8', '#46b8ee', '#d3f0ff'], support: 'tin', tints: ['#e5574b', '#59b36a', '#f3b53a', '#e58ab0', '#5a9bd8'], bouncer: ['#59c26b', '#e9ffd9'],
    floor: () => picture(256, 256, (g, w) => { for (let i = 0; i < 4; i++) { g.fillStyle = (i + (i >> 1)) % 2 ? '#fbf3e4' : '#f3c9a4'; g.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128); } g.strokeStyle = '#e4d3bb'; g.lineWidth = 4; g.strokeRect(0, 0, w, w); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); }, 40, 8),
    wall: () => picture(256, 256, (g, w, h) => { g.fillStyle = '#ffe2a6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff3d3'; g.lineWidth = 7; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 64, 0, 64, 64); g.strokeRect(i * 64 - 32, 64, 64, 64); g.strokeRect(i * 64, 128, 64, 64); g.strokeRect(i * 64 - 32, 192, 64, 64); } g.fillStyle = '#ffd07c'; g.fillRect(4, 4, 56, 56); g.fillRect(164, 132, 56, 56); }, 24, 3.6),
    big: ['toaster', 'cereal', ['mug', '#e5574b'], 'cereal'], mid: ['apple', ['cupcake', '#ff9cc4'], 'jam', ['mug', '#4fa3dc'], ['shaker', '#f7f7fb'], ['cupcake', '#fff0d0'], 'cereal'], low: ['apple', ['cupcake', '#ff9cc4'], 'jam'],
  },
  bathroom: {
    icon: '#35b6d6', sky: '#d3f4fb', sun: '#ffffff', sunK: 2.5, sky2: '#e9fbff', ground: '#6cc6dd', amb: 1.2, floorRough: 0.08, water: true,
    track: ['#ff5f9e', '#ff86b8', '#ffe0ec'], support: 'cup', tints: ['#ffd23f', '#7fd8c4', '#ff9d6b', '#b79bf0', '#fff'], bouncer: ['#ffd23f', '#fff'],
    floor: () => picture(512, 512, (g, w, h) => { g.fillStyle = '#4cc3e4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fe2f5'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = (i * 137) % w, y = (i * 83) % h; for (const ox of [0, -w]) { g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + 30, y - 16, x + ox + 60, y); g.quadraticCurveTo(x + ox + 90, y + 16, x + ox + 120, y); g.stroke(); } } }, 26, 6),
    wall: () => picture(256, 256, (g, w) => { g.fillStyle = '#c4ecf4'; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i * 5 + j * 3) % 7 === 0 ? '#7fd0e4' : (i + j) % 3 ? '#f4fdff' : '#e6f8fc'; g.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); } }, 18, 2.8),
    big: [['shampoo', '#59c26b'], ['brush', '#ff6a8a'], 'duck', ['shampoo', '#a77bea']], mid: ['duck', 'boat', 'soap', ['shampoo', '#ff9d3b'], 'foam', ['brush', '#4fa3dc'], 'foam'], low: ['duck', 'foam', 'boat', 'foam'],
  },
  lounge: {
    icon: '#e2453c', night: true, sky: '#3a2740', sun: '#ffd9a0', sunK: 2.1, sky2: '#ffcf9a', ground: '#7a3b35', amb: 0.95, floorRough: 0.75,
    track: ['#e3342f', '#f4574b', '#ffffff'], support: 'gift', tints: ['#e2453c', '#3f9c58', '#ffd23f', '#5a9bd8', '#c55fc0'], bouncer: ['#3f9c58', '#ffe9a8'],
    floor: () => boards('#a5653d', '#985a35', '#5a2f18'),
    wall: () => picture(256, 256, (g, w, h) => { g.fillStyle = '#7d2f45'; g.fillRect(0, 0, w, h); g.fillStyle = '#8b384f'; for (let i = 0; i < 4; i += 2) g.fillRect(i * 64, 0, 64, h); g.fillStyle = '#d99a5f'; for (const [x, y] of [[32, 40], [96, 104], [160, 168], [224, 232], [160, 40], [224, 104], [32, 168], [96, 232]]) { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 3 : 8; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } }, 22, 3.4),
    big: ['tree', 'fire', 'tree', ['gift', ['#3f9c58', '#ffd23f']]], mid: [['gift', ['#e2453c', '#fff']], ['bauble', '#e2453c'], 'cane', 'ginger', ['gift', ['#5a9bd8', '#fff']], ['bauble', '#3f9c58'], 'teddy'], low: [['gift', ['#ffd23f', '#e2453c']], ['bauble', '#5a9bd8'], 'cane'],
  },
};
const SUPPORT = {
  block: () => merge([P(box(1.7, 1.16, 1.7, 0.08, 1), '#fff', [0, 0.58, 0]), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => P(tube(0.26, 0.26, 0.16, 12), '#fff', [x * 0.42, 1.2, z * 0.42]))]),
  log: () => merge([P(tube(0.75, 0.75, 1.2, 14), '#fff', [0, 0.6, 0]), P(tube(0.8, 0.8, 0.12, 14), '#dcdcdc', [0, 0.1, 0])]),
  tin: () => merge([P(tube(0.9, 0.9, 1.1, 20), '#fff', [0, 0.6, 0]), ...[0.06, 1.14].map(y => P(tube(0.95, 0.95, 0.1, 20), '#e6e9ee', [0, y, 0]))]),
  cup: () => P(tube(0.8, 1, 1.2, 20), '#fff', [0, 0.6, 0]),
  gift: () => merge([P(box(1.8, 1.18, 1.8, 0.06, 1), '#fff', [0, 0.6, 0]), P(box(0.34, 1.2, 1.84, 0.02), '#fff4c9', [0, 0.6, 0]), P(box(1.84, 1.2, 0.34, 0.02), '#fff4c9', [0, 0.6, 0])]),
};

export function furnish(id, track, mat, floorY) {
  const R = ROOMS[id], g = new T.Group(), L = track.end + 70, mid = track.end / 2, WALL = -36;
  let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const made = {}, shape = p => { const [k, a] = Array.isArray(p) ? p : [p], key = k + a; return made[key] ||= PROPS[k](a); };
  const floorTex = R.floor(), floor = new T.Mesh(new T.PlaneGeometry(L + 120, 90), new T.MeshStandardMaterial({ map: floorTex, roughness: R.floorRough }));
  floorTex.repeat.x *= (L + 120) / 330; floor.rotation.x = -HALF; floor.position.set(mid, floorY, -6); floor.receiveShadow = true; g.add(floor);
  const lit = [];
  if (R.wall) {
    const t = R.wall(), wall = new T.Mesh(new T.PlaneGeometry(L + 120, 52), new T.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    t.repeat.x *= (L + 120) / 330; wall.position.set(mid, floorY + 26, WALL); g.add(wall);
    g.add(new T.Mesh(merge([P(box(L + 120, 2.6, 0.8, 0.1), R.night ? '#f0dcc0' : '#fff', [mid, floorY + 1.3, WALL + 0.4])]), mat));
    for (let x = 6; x < L; x += 62) {                                         // windows, or fairy lights at night
      const c = R.night ? '#22305e' : '#bfe6ff', f = [P(box(16, 15, 0.4, 0.2), '#fff', [x, 13, WALL + 0.2]), P(box(14.4, 13.4, 0.5, 0.1), c, [x, 13, WALL + 0.25]), P(box(0.7, 14, 0.7, 0.1), '#fff', [x, 13, WALL + 0.3]), P(box(15, 0.7, 0.7, 0.1), '#fff', [x, 13, WALL + 0.3]), P(box(18, 0.8, 2, 0.2), '#fff', [x, 5.4, WALL + 0.8])];
      if (id !== 'bathroom') for (const k of [1, -1]) f.push(P(box(4, 19, 0.9, 0.4), R.night ? '#2f7a4a' : id === 'kitchen' ? '#ff8f6b' : '#ffd760', [x + k * 9.4, 12.4, WALL + 0.9]));
      g.add(new T.Mesh(merge(f), mat));
      if (R.night) lit.push([x - 4, 16.5, WALL + 0.8, '#fff6cf'], ...[[-5, 11], [3, 9], [5, 15], [-2, 13], [2, 18]].map(([a, b]) => [x + a, b, WALL + 0.7, '#fff']));
    }
    if (R.night) for (let x = -30; x < L; x += 2.2) lit.push([x, 22.5 - Math.abs(Math.sin(x * 0.16)) * 3.6, WALL + 1, ['#ff5148', '#ffd23f', '#5cd67a', '#5cb8f2'][Math.round(x / 2.2) & 3]]);
  } else {
    const parts = []; for (let x = -50; x < L + 20; x += 3.1) parts.push(P(slab([[-1.4, 0], [1.4, 0], [1.4, 9], [0, 10.6], [-1.4, 9]], 0.5, 0.2, 0.08), Math.round(x / 3.1) % 2 ? '#fff' : '#f3f0e6', [x, floorY, WALL + 1]));
    parts.push(P(box(L + 90, 0.9, 0.4, 0.1), '#e6e2d4', [mid, floorY + 2.6, WALL + 0.6]), P(box(L + 90, 0.9, 0.4, 0.1), '#e6e2d4', [mid, floorY + 7, WALL + 0.6])); g.add(new T.Mesh(merge(parts), mat));
    const hills = []; for (let x = -60; x < L + 60; x += 34) hills.push(P(new T.SphereGeometry(26, 18, 10), rnd() > 0.5 ? '#7fcb6b' : '#8fd67a', [x + rnd() * 10, floorY - 8 + rnd() * 5, WALL - 34 - rnd() * 8]));
    for (let x = -50; x < L + 60; x += 25) { const y = 20 + rnd() * 9; for (const [a, b, r] of [[0, 0, 3.4], [3.6, -0.6, 2.5], [-3.6, -0.7, 2.6], [1.4, 1.7, 2.4]]) hills.push(P(ball(r, 12), '#fff', [x + a, y + b, WALL - 24], [0, 0, 0], [1.1, 0.9, 0.7])); }
    const far = new T.Mesh(merge(hills), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); g.add(far);
  }
  const place = (list, x, z, s, face = 0) => { const m = new T.Mesh(shape(list), mat); m.position.set(x, floorY - (R.water ? 0.5 : 0), z); m.rotation.y = face; m.scale.setScalar(s); m.castShadow = z > -14; m.receiveShadow = true; g.add(m); return m; };
  const bob = [];
  for (let x = -10, i = 0; x < L; x += 27, i++) place(R.big[i % R.big.length], x + rnd() * 6, -27 + rnd() * 2, 1.35, (rnd() - 0.5) * 0.4);
  for (let x = -14, i = 0; x < L; x += 10.5, i++) { const m = place(R.mid[i % R.mid.length], x + rnd() * 4, -13 - rnd() * 5 + track.zAt(x).z * 0.4, 0.9 + rnd() * 0.35, (rnd() - 0.5) * 0.9); if (R.water) bob.push(m); }
  for (let x = 2, i = 0; x < L; x += 16, i++) { const m = place(R.low[i % R.low.length], x + rnd() * 6, 9.5 + rnd() * 3 + track.zAt(x).z * 0.4, 0.5 + rnd() * 0.12, (rnd() - 0.5) * 1.2); if (R.water) bob.push(m); }
  if (lit.length) g.add(new T.Mesh(glow(lit), new T.MeshBasicMaterial({ vertexColors: true, fog: false })));

  // What holds the track up.
  const spots = [];
  for (const run of track.runs) {
    let last = -1e9;
    for (let i = 2; i < run.length - 2; i++) { const p = run[i]; if (p.kind === 'loop' || p.x - last < 7 || track.loops.some(l => Math.abs(l.cx - p.x) < l.r + 2.5)) continue; last = p.x; spots.push(p); }
    if (last < 0 && run.length > 4) spots.push(run[run.length >> 1]);
  }
  const boxes = []; for (const p of spots) { const h = p.y - 0.4 - Math.abs(Math.tan(p.a)) * 1.05 - floorY, k = Math.max(1, Math.round(h / 1.2)); for (let i = 0; i < k; i++) boxes.push([p.x, floorY + i * h / k, p.z, h / k / 1.2, (rnd() - 0.5) * 0.35]); }
  const im = new T.InstancedMesh(SUPPORT[R.support](), mat, boxes.length), M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), C = new T.Color();
  boxes.forEach(([x, y, z, s, r], i) => { im.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(up, r), new T.Vector3(1, s, 1))); im.setColorAt(i, C.set(R.tints[Math.floor(rnd() * R.tints.length)])); });
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  return { group: g, update(t) { if (R.water) { floorTex.offset.x = t * 0.012; floorTex.offset.y = Math.sin(t * 0.4) * 0.02; bob.forEach((m, i) => { m.position.y = floorY - 0.5 + Math.sin(t * 1.4 + i) * 0.22; m.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.05; }); } } };
}
