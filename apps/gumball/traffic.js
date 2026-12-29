// The small things that make each car on the road somebody's car: signs, stripes and number plates that follow the shape of the body, things
// strapped to the roof, blinking indicators and brake lights. And the police: a fast car, a 4x4 and a sports car, in checks, with a proper light bar.
import * as T from './vendor/three.js';
import { WORDS, PRINT, printed } from './trucks.js';
import { part as P, merge, box, ball, tube, ring, slab, star, picture } from './shapes.js';
const H = Math.PI / 2, M = new T.Matrix4(), M2 = new T.Matrix4(), S = new T.Vector3(), C = new T.Color(), COLS = 4, ROWS = 16;
// Which of the cars in traffic.bin the police drive.
const POLICE = [1, 4, 9];

// ---- everything printed, in one picture of 4 by 16 little signs
const words = (c, s, x, y, size, colour, wide = 230) => { c.fillStyle = colour; c.font = `italic 800 ${size}px Barlow Condensed, "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, wide); };
const band = (c, colour, y = 8, h = 48) => { c.fillStyle = colour; c.fillRect(0, y, 256, h); }, checks = (c, a, b, y, h, n = 16, rows = 2) => { for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) { c.fillStyle = (i + k) % 2 ? a : b; c.fillRect(i * 256 / n, y + k * h / rows, 256 / n + 0.5, h / rows + 0.5); } };
const SIGNS = [
  c => { band(c, '#ffffff', 0, 64); checks(c, '#1746d1', '#ffe21a', 0, 26, 12); checks(c, '#1746d1', '#ffe21a', 54, 10, 12, 1); words(c, 'POLICE', 128, 42, 28, '#10226b'); },
  c => { for (let i = -2; i < 12; i++) { c.fillStyle = i % 2 ? '#ff2a1c' : '#ffe21a'; c.beginPath(); const a = i * 26 - 4; c.moveTo(a, 64); c.lineTo(a + 26, 64); c.lineTo(a + 58, 0); c.lineTo(a + 32, 0); c.fill(); } c.fillStyle = '#ffffff'; c.fillRect(66, 12, 124, 40); words(c, 'POLICE', 128, 34, 40, '#10226b', 112); },
  c => { words(c, 'POLICE', 128, 34, 66, '#1746d1'); },
  c => { checks(c, '#17121f', '#ffffff', 18, 28, 18); c.fillStyle = '#ffc400'; c.fillRect(74, 8, 108, 48); words(c, 'TAXI', 128, 34, 44, '#17121f'); },
  c => { band(c, '#ff5fc0'); words(c, 'SPIN & SCOOT DRIVING', 128, 34, 34, '#ffffff'); }, c => { band(c, '#19a8ff'); words(c, 'DRIP DROP PLUMBING', 128, 34, 34, '#ffffff'); }, c => { band(c, '#12b85a'); words(c, 'PIZZA IN A HURRY', 128, 34, 36, '#fff36a'); }, c => { band(c, '#2a0f7a'); words(c, 'DISCO DAVE', 128, 34, 46, '#ff6fe0'); },
  c => { for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#ff7a1f' : '#ffd21f'; c.beginPath(); c.moveTo(256, 58 - i * 2); c.quadraticCurveTo(140, 60 - i * 3, 20 + i * 26, 6 + (i * 17) % 34); c.quadraticCurveTo(150, 34, 256, 10 + i * 2); c.fill(); } },
  c => { for (const [x, k] of [[28, '#ff5fc0'], [78, '#ffd21f'], [128, '#ffffff'], [178, '#7dff5a'], [228, '#ff7a1f']]) { c.fillStyle = k; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.047) * 13, 32 + Math.sin(i * 1.047) * 13, 8.5, 0, 7); c.fill(); } c.fillStyle = k === '#ffd21f' ? '#ff7a1f' : '#ffc400'; c.beginPath(); c.arc(x, 32, 8, 0, 7); c.fill(); } },
  c => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(128, 32, 30, 0, 7); c.fill(); words(c, '53', 128, 35, 46, '#17121f'); c.fillStyle = '#ffffffd0'; c.fillRect(0, 26, 88, 5); c.fillRect(0, 36, 88, 5); c.fillRect(168, 26, 88, 5); c.fillRect(168, 36, 88, 5); },
  c => { c.fillStyle = '#ffe21a'; c.beginPath(); for (const [x, y] of [[250, 6], [120, 22], [136, 36], [4, 58], [104, 44], [90, 28]]) c.lineTo(x, y); c.fill(); }, c => { for (let i = 0; i < 6; i++) { c.fillStyle = ['#ff3b4e', '#ff9a1e', '#ffe21a', '#2fd05a', '#2f8dff', '#a35bff'][i]; c.fillRect(0, 14 + i * 6, 256, 6.3); } },
  c => { band(c, '#ffffff', 20, 9); band(c, '#ffffff', 34, 5); }, c => { band(c, '#17121f', 18, 28); c.fillStyle = '#ffd21f'; for (let i = 0; i < 11; i++) { c.beginPath(); c.arc(16 + i * 23, 32, 7, 0, 7); c.fill(); } }, c => { band(c, '#ffffff'); words(c, 'JUST MARRIED', 128, 34, 42, '#ff2e88'); },
  ...['GU11 MBL', 'BIG 80Y', 'V4 ROOM', 'M3 TAL', 'BU22 LE', 'R4 INBO', 'HO77 ROD', 'W0 BBLE'].map((t, i) => c => { c.fillStyle = '#17121f'; c.beginPath(); c.roundRect(2, 2, 252, 60, 12); c.fill(); c.fillStyle = i % 3 ? '#ffd83a' : '#ffffff'; c.beginPath(); c.roundRect(6, 6, 244, 52, 9); c.fill(); words(c, t, 128, 35, 46, '#17121f', 228); }),
  ...['MY OTHER CAR IS A FROG', 'HONK IF YOU LOVE LOOPS', 'NO COINS LEFT INSIDE', 'I BRAKE FOR GUMBALLS'].map((t, i) => c => { band(c, ['#ffffff', '#ffe21a', '#ff5fc0', '#19e0ff'][i], 14, 36); words(c, t, 128, 34, 27, '#17121f', 244); }),
  ...PRINT.map((t, i) => c => { const [bg, fg] = i === 0 ? ['#ffe21a', '#d3172e'] : i === 1 ? ['#ffffff', '#ff2e88'] : i < 5 ? ['', '#ffffff'] : i < 7 ? [['#1746d1', '#ff7a1f'][i - 5], '#ffffff'] : i === 7 ? ['#ffc400', '#17121f'] : i === 8 ? ['#0b0a12', '#ffb400'] : i === 9 ? ['', '#ffffff'] : ['#fff4e0', '#ff2e88']; if (bg) band(c, bg, 2, 60); if (i > 1 && i < 5) { c.lineWidth = 5; c.strokeStyle = '#1c1d22'; c.lineJoin = 'round'; c.font = 'italic 800 40px Barlow Condensed, "Arial Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(t, 128, 35, 238); } words(c, t, 128, 35, i > 1 && i < 5 ? 40 : 46, fg, 238); }),
];
const PLATE = 16, BUMPER = 24, TRUCK = 28, sheet = () => picture(1024, 1024, c => SIGNS.forEach((f, i) => { c.save(); c.beginPath(); c.rect(i % COLS * 256, (i >> 2) * 64, 256, 64); c.clip(); c.translate(i % COLS * 256, (i >> 2) * 64); f(c); c.restore(); }));
const cell = i => C.setRGB(i % COLS / COLS, -(i >> 2) / ROWS, 0);          // how far to slide the picture for sign number i

// ---- finding the body: how far out it is along one axis, at a given spot
function probe(geo) {
  const p = geo.attributes.position.array, ix = geo.index.array; return (axis, sign, u, v) => { const [a, b] = [0, 1, 2].filter(e => e !== axis); let best = -9; for (let t = 0; t < ix.length; t += 3) { const A = ix[t] * 3, B = ix[t + 1] * 3, D = ix[t + 2] * 3, d = (p[B + b] - p[D + b]) * (p[A + a] - p[D + a]) + (p[D + a] - p[B + a]) * (p[A + b] - p[D + b]); if (Math.abs(d) < 1e-9) continue; const w = ((p[B + b] - p[D + b]) * (u - p[D + a]) + (p[D + a] - p[B + a]) * (v - p[D + b])) / d, x = ((p[D + b] - p[A + b]) * (u - p[D + a]) + (p[A + a] - p[D + a]) * (v - p[D + b])) / d, y = 1 - w - x; if (w < -1e-4 || x < -1e-4 || y < -1e-4) continue; best = Math.max(best, sign * (w * p[A + axis] + x * p[B + axis] + y * p[D + axis])); } return best; };
}
// A sign that hugs the body. axis 2: the doors, 0: the front or back, 1: the bonnet or boot. `flip` turns the picture round.
function wrap(far, axis, sign, [u0, u1], [v0, v1], nu, nv, flip) {
  const g = new T.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal, d = []; for (let i = 0; i < p.count; i++) { const U = u0 + (u1 - u0) * (p.getX(i) + 0.5), V = v0 + (v1 - v0) * (p.getY(i) + 0.5); d.push(axis === 0 ? far(0, sign, V, U) : far(axis, sign, U, V)); }
  const seen = d.filter(v => v > -8).sort((a, b) => a - b), mid = seen[seen.length >> 1] || 0.8; for (let i = 0; i < d.length; i++) if (Math.abs(d[i] - mid) > 0.2) d[i] = Math.abs((d[i - 1] ?? mid) - mid) < 0.2 ? d[i - 1] ?? mid : mid;
  for (let i = 0; i < p.count; i++) { const U = u0 + (u1 - u0) * (p.getX(i) + 0.5), V = v0 + (v1 - v0) * (p.getY(i) + 0.5), o = (d[i] + (axis === 2 ? 0.018 : 0.03)) * sign; if (axis === 2) p.setXYZ(i, U, V, o); else if (axis === 0) p.setXYZ(i, o, V, U); else p.setXYZ(i, U, o, V); n.setXYZ(i, axis === 0 ? sign : 0, axis === 1 ? 1 : 0.15, axis === 2 ? sign : 0); let x = uv.getX(i), y = uv.getY(i); if (axis === 1) { const q = x; x = flip ? y : 1 - y; y = flip ? q : 1 - q; } else if (flip) x = 1 - x; uv.setXY(i, x / COLS, 1 - (1 - y) / ROWS); } // make sure it faces outwards
  const ix = [...g.index.array], at = (i, k) => p.array[ix[i] * 3 + k], [a, b] = [(axis + 1) % 3, (axis + 2) % 3], turn = (at(1, a) - at(0, a)) * (at(2, b) - at(0, b)) - (at(1, b) - at(0, b)) * (at(2, a) - at(0, a)); if (turn * sign < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); return g;
}
const join = list => { const g = new T.BufferGeometry(), out = { position: [], normal: [], uv: [] }, ix = []; let n = 0; for (const q of list) { for (const k in out) out[k].push(...q.attributes[k].array); ix.push(...[...q.index.array].map(i => i + n)); n += q.attributes.position.count; } for (const [k, z] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(out[k]), z)); g.setIndex(ix); return g; };

// ---- what people strap to the roof. Each sits on y = 0.
const bar = x => P(box(0.06, 0.1, 1.25, 0.01, 1), '#8a919c', [x, 0.05, 0]), wheelAt = (x, y, z, r = 0.3) => [P(ring(r, 0.035, 16), '#17181b', [x, y, z]), P(tube(0.04, 0.04, 0.08, 6), '#dfe6f0', [x, y, z], [H, 0, 0])];
const ROOF = {
  taxi: () => [P(box(0.34, 0.3, 0.95, 0.06, 1), '#ffd21f', [-0.3, 0.17, 0]), P(box(0.36, 0.11, 0.74, 0.01, 1), '#17181b', [-0.3, 0.18, 0])],
  luggage: () => [bar(-0.85), bar(0.25), P(box(0.75, 0.4, 0.5, 0.08, 2), '#a0522d', [-0.65, 0.3, 0.32]), P(box(0.77, 0.06, 0.52, 0.01, 1), '#ffd21f', [-0.65, 0.33, 0.32]), P(box(0.6, 0.34, 0.55, 0.08, 2), '#19a8ff', [0.1, 0.27, 0.3]), P(box(0.9, 0.3, 0.45, 0.08, 2), '#ff5fc0', [-0.35, 0.25, -0.35]), P(box(0.5, 0.28, 0.4, 0.08, 2), '#ffc400', [-0.55, 0.62, 0.1])],
  board: () => [bar(-0.8), bar(0.25), P(ball(1, 18), '#ff7a1f', [-0.25, 0.15, 0.25], [0, 0, 0], [1.5, 0.05, 0.3]), P(ball(1, 18), '#00c2d4', [-0.25, 0.17, -0.35], [0, 0, 0], [1.4, 0.05, 0.28]), P(box(2.8, 0.03, 0.05, 0.01, 1), '#ffffff', [-0.25, 0.21, 0.25])],
  bike: () => [bar(-0.8), bar(0.25), ...[0.34, -0.34].flatMap((z, i) => { const c = i ? '#ff2038' : '#7dff5a', rod = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return P(tube(0.032, 0.032, l, 6), c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) - H]); }; return [...wheelAt(-0.85, 0.42, z), ...wheelAt(0.25, 0.42, z), rod([-0.85, 0.42], [-0.35, 0.42]), rod([-0.35, 0.42], [0.12, 0.8]), rod([-0.5, 0.85], [0.12, 0.8]), rod([-0.5, 0.88], [-0.35, 0.42]), rod([-0.85, 0.42], [-0.5, 0.85]), rod([0.25, 0.42], [0.1, 0.95]), P(box(0.26, 0.06, 0.12, 0.02, 1), '#17181b', [-0.5, 0.92, z]), P(box(0.05, 0.05, 0.42, 0.01, 1), '#17181b', [0.1, 0.97, z])]; })],
  tree: () => [bar(-0.8), bar(0.25), P(tube(0.09, 0.09, 0.5, 8), '#8a5a30', [-1.35, 0.33, 0], [0, 0, H]), ...[0, 1, 2, 3].map(i => P(new T.ConeGeometry(0.46 - i * 0.08, 0.85, 9), i % 2 ? '#3fae3a' : '#2f8f3c', [-0.85 + i * 0.5, 0.36, 0], [0, 0, -H])), ...[0, 1, 2, 3, 4].map(i => P(ball(0.07, 6), ['#ff3b4e', '#ffd21f', '#2f8dff'][i % 3], [-1 + i * 0.42, 0.7 - i * 0.05, i % 2 ? 0.18 : -0.16])), P(star(0.17, 0.06, 0.01), '#ffd21f', [1.12, 0.36, 0], [0, 0, 0])],
  boat: () => [bar(-0.8), bar(0.3), P(slab([[-1.6, 0.42], [1.2, 0.42], [1.75, 0.62], [1.1, 0.16], [-1.4, 0.16]], 0.8, 0.04, 0.04), '#ff9a1e'), P(box(2.3, 0.05, 0.56, 0.01, 1), '#7a2c10', [-0.25, 0.46, 0]), P(tube(0.03, 0.03, 2.4, 6), '#f0d8a0', [-0.2, 0.54, 0.14], [0, 0, H])],
  pizza: () => [P(tube(0.5, 0.5, 0.1, 20), '#e6a24a', [-0.3, 0.56, 0], [0.1, 0, H * 0.72]), P(tube(0.42, 0.42, 0.12, 20), '#ffd45a', [-0.31, 0.56, 0], [0.1, 0, H * 0.72]), ...[1, -1].flatMap(k => [0, 1, 2, 3, 4].map(i => { const u = Math.cos(i * 1.257) * 0.26; return P(ball(0.09, 7), '#d9261c', [-0.3 - k * 0.055 + u * 0.42, 0.56 + k * 0.025 + u * 0.9, Math.sin(i * 1.257) * 0.26]); })), P(tube(0.05, 0.05, 0.4, 6), '#8a919c', [-0.25, 0.16, 0])],
  ladder: () => [bar(-0.9), bar(0.35), ...[1, -1].map(k => P(box(3, 0.08, 0.07, 0.01, 1), '#ffc400', [-0.25, 0.14, k * 0.24])), ...Array.from({ length: 9 }, (_, i) => P(box(0.05, 0.05, 0.48, 0.01, 1), '#ffe27a', [-1.6 + i * 0.34, 0.14, 0])), P(tube(0.09, 0.09, 2.4, 9), '#dfe6f0', [-0.2, 0.16, 0.48], [0, 0, H])],
  duck: () => [P(ball(0.44, 14), '#ffd21f', [-0.4, 0.34, 0], [0, 0, 0], [1.25, 0.8, 1]), P(ball(0.29, 12), '#ffd21f', [0, 0.82, 0]), P(ball(0.13, 8), '#ff7a1f', [0.3, 0.78, 0], [0, 0, 0], [1.2, 0.5, 1]), ...[1, -1].flatMap(k => [P(ball(0.05, 6), '#17121f', [0.2, 0.9, k * 0.16]), P(ball(0.22, 8), '#ffb400', [-0.45, 0.4, k * 0.38], [0, 0, 0], [1.3, 0.7, 0.4])])],
  box: () => [bar(-0.9), bar(0.3), P(box(2, 0.42, 0.85, 0.16, 3), '#2b2d36', [-0.3, 0.32, 0]), P(box(1.7, 0.03, 0.05, 0.01, 1), '#8a919c', [-0.3, 0.535, 0.2]), P(box(1.7, 0.03, 0.05, 0.01, 1), '#8a919c', [-0.3, 0.535, -0.2])],
};
const NAMES = Object.keys(ROOF);
// The light bar and the rest of the police kit. The lenses are drawn apart, because they flash.
const lightBar = () => [P(box(0.4, 0.1, 1.5, 0.04, 2), '#15171c', [-0.3, 0.09, 0]), P(box(0.34, 0.2, 0.3, 0.04, 2), '#e9eef6', [-0.3, 0.22, 0]), ...[0.6, -0.6].map(k => P(box(0.1, 0.1, 0.08, 0.01, 1), '#8a919c', [-0.3, 0.02, k])), ...[1, -1].map(k => P(ball(0.06, 6), '#ffb400', [-0.51, 0.13, k * 0.3])), P(tube(0.014, 0.022, 0.95, 5), '#17181b', [-0.75, 0.45, 0.42], [0, 0, 0.35]), P(ball(0.04, 6), '#17181b', [-0.91, 0.9, 0.42])];
const lens = k => () => [P(box(0.36, 0.22, 0.56, 0.08, 2), '#ffffff', [-0.3, 0.24, k * 0.45])];
const ram = () => [P(box(0.08, 0.1, 1.2, 0.03, 1), '#2b2d33', [0.14, 0.42, 0]), P(box(0.08, 0.1, 1.2, 0.03, 1), '#2b2d33', [0.14, 0.72, 0]), ...[0.4, -0.4].flatMap(k => [P(box(0.12, 0.52, 0.09, 0.02, 1), '#17181b', [0.17, 0.56, k]), P(box(0.3, 0.07, 0.07, 0.01, 1), '#17181b', [0, 0.45, k])]), ...[0.62, -0.62].map(k => P(box(0.07, 0.1, 0.2, 0.02, 1), k > 0 ? '#ff2a2a' : '#2f6bff', [0.14, 0.58, k]))];

export class Traffic {
  constructor(world, Many) { this.w = world; this.Many = Many; this.all = []; this.many = {}; }
  // Once the cars have arrived: measure each and fit its signs.
  fit(models) {
    const { w, Many } = this, g = w.group, art = sheet(), ink = new T.MeshLambertMaterial({ map: art, emissive: '#ffffff', emissiveMap: art, emissiveIntensity: 0.18, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // each sign's colour slot holds which picture to show
    ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv+=instanceColor.xy;vEmissiveMapUv+=instanceColor.xy;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=vec3(1.);'); };
    const many = (geo, mat, max, tinted) => { const m = new Many(g, geo, mat, max, tinted); this.all.push(m); return m; };
    this.body = models.map((sizes, i) => { const far = probe(sizes[1].m.geometry), F = (...a) => far(...a), roof = Math.max(F(1, 1, -0.4, 0.05), i === 7 ? 1.02 : 0), back = F(0, -1, 0.6, 0.06), front = F(0, 1, 0.6, 0.06), hugs = [1, -1].map(k => wrap(F, 2, k, [-0.92, 0.92], [0.46, 0.92], 12, 4, k < 0)), plates = [wrap(F, 0, -1, [-0.27, 0.27], [0.5, 0.635], 2, 1), wrap(F, 0, 1, [-0.24, 0.24], [0.4, 0.52], 2, 1, true)];
      const q = { roof, back, front, side: many(join(hugs), ink, 12, true), plate: many(join(plates), ink, 12, true), sticker: many(wrap(F, 0, -1, [0.12, 0.62], [0.84, 0.965], 3, 1), ink, 12, true) }; if (POLICE.includes(i)) { q.rear = many(wrap(F, 0, -1, [-0.62, 0.62], [0.68, 0.95], 8, 3), ink, 4, true); q.hood = many(wrap(F, 1, 1, [0.9, 1.45], [-0.55, 0.55], 4, 8), ink, 4, true); } return q; });
    this.card = many(new T.PlaneGeometry(1, 1).translate(0, 0, 0), ink, 60, true); { const uv = this.card.m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / COLS, 1 - (1 - uv.getY(i)) / ROWS); }
    for (const [k, make] of Object.entries(ROOF)) this.many[k] = many(merge(make()), w.toy, 8); this.many.bar = many(merge(lightBar()), w.gloss, 6); this.many.ram = many(merge(ram()), w.toy, 6); for (const [k, s] of [['left', -1], ['right', 1]]) this.many[k] = many(merge(lens(s)()), w.mats.glow, 6, true);
  }
  shadows(on) { for (const k of [...NAMES, 'bar']) if (this.many[k]) this.many[k].m.castShadow = !!on; }
  begin() { for (const m of this.all) m.begin(); } done() { for (const m of this.all) m.done(); }
  on(m, k, x, y, colour) { M.copy(m); const e = M.elements; e[12] += e[0] * x + e[4] * y; e[13] += e[1] * x + e[5] * y; e[14] += e[2] * x + e[6] * y; this.many[k].put(M, colour); }
  // A little light somewhere on the car: along, up, and to the right.
  glow(m, x, y, z, size, colour) { const e = m.elements; this.w.shine.put(e[12] + e[0] * x + e[4] * y + e[8] * z, e[13] + e[1] * x + e[5] * y + e[9] * z, e[14] + e[2] * x + e[6] * y + e[10] * z, size, colour); }
  car(q, m, ds, kind) {
    const b = this.body?.[kind], n = q.look || 0; if (!b || ds > 95) return; if (ds < 45) b.plate.put(m, cell(PLATE + n % 8)); const taxi = n % 9 === 0, sign = taxi ? 3 : 4 + (n >> 1) % 12, top = taxi ? 'taxi' : sign === 6 ? 'pizza' : (n >> 3) % 5 < 3 && kind !== 7 ? NAMES[1 + (n >> 2) % (NAMES.length - 1)] : ''; if (taxi || (n >> 4) % 3) b.side.put(m, cell(sign)); if (ds < 40 && (n >> 2) % 3 === 0) b.sticker.put(m, cell(BUMPER + (n >> 5) % 4)); if (top) this.on(m, top, 0, b.roof - 0.02); if (!q.gone) this.lamps(q, m, ds, b.back, b.front);
  }
  // The writing on a truck: its plate, its firm, its warnings.
  truck(q, m, ds) {
    if (!this.card || ds > 60) return; const n = q.look || 0; for (const [key, x, y, z, w, h] of WORDS[q.kind] || []) { const back = Math.abs(z) < 1; M2.makeRotationY(back ? -Math.PI / 2 : z > 0 ? 0 : Math.PI).scale(S.set(w, h, 1)); M2.setPosition(x, y, z); this.card.put(M2.premultiply(m), cell(key === 'plate' ? PLATE + n % 8 : TRUCK + printed(key, n))); }
  }
  // Indicators before a change of lane, and brake lights in a queue.
  lamps(q, m, ds, back, front, y = 0.78, z = 0.62) {
    if (ds > 75 || ds < -10) return; if (q.side && Math.sin(this.w.time * 15) > -0.2) { this.glow(m, -back - 0.08, y, q.side * z, 1.5, '#ff9a00'); this.glow(m, front, y - 0.1, q.side * z, 1.2, '#ff9a00'); } if (q.v < q.cruise * 0.88) for (const k of [-1, 1]) this.glow(m, -back - 0.08, y, k * z, 1.5, '#ff1a10');
  }
  police(q, m, ds) {
    const kind = POLICE[(q.look || 0) % 3], b = this.body?.[kind]; if (!b) return kind; const slow = q.home, t = slow ? this.w.time * 1.9 + q.id : this.w.time * 9 + q.id * 1.7, beat = slow ? Math.floor(t) % 2 * 2 : Math.floor(t) % 4, flash = slow ? 1 : Math.floor(t * 4) % 2, l = beat < 2 && flash, r = beat > 1 && flash; b.side.put(m, cell(0)); b.rear.put(m, cell(1)); b.hood.put(m, cell(2)); b.plate.put(m, cell(PLATE + q.id % 8)); this.on(m, 'bar', 0, b.roof - 0.03); this.on(m, 'left', 0, b.roof - 0.03, l ? '#9fc0ff' : '#1a49e0'); this.on(m, 'right', 0, b.roof - 0.03, r ? '#ffb0a8' : '#d8141c'); this.on(m, 'ram', b.front, 0);
    if (!q.gone) { this.glow(m, -0.3, b.roof + 0.2, l ? -0.5 : 0.5, l || r ? slow ? 10 : 7.5 : 3, l || !r && beat < 2 ? '#3a7bff' : '#ff2a2a'); if (ds > -6) for (const k of [-1, 1]) if ((k > 0) === beat < 2) this.glow(m, b.front, 0.72, k * 0.6, 2, '#ffffff'); } return kind;
  }
}
