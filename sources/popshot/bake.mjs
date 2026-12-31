// Works out the light in Popshot's test room and saves it as apps/popshot/room.bin. Run: npm run bake (about a minute).
// Needed again whenever a block or lamp in room.js moves.
import { writeFileSync } from 'node:fs';
import { BLOCKS, LAMPS, PAINT, PROBE, HALL, meshes } from '../../apps/popshot/room.js';
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const B = BLOCKS.map(b => [...b.min, ...b.max, PAINT[b.mat]]);
function cast(ox, oy, oz, dx, dy, dz, far) {
  let best = far, hit = null, ax = 0;
  const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
  for (const b of B) {
    let a = (b[0] - ox) * ix, c = (b[3] - ox) * ix, t0 = Math.min(a, c), t1 = Math.max(a, c), k = 0;
    a = (b[1] - oy) * iy; c = (b[4] - oy) * iy; let lo = Math.min(a, c); if (lo > t0) { t0 = lo; k = 1; } t1 = Math.min(t1, Math.max(a, c));
    a = (b[2] - oz) * iz; c = (b[5] - oz) * iz; lo = Math.min(a, c); if (lo > t0) { t0 = lo; k = 2; } t1 = Math.min(t1, Math.max(a, c));
    if (t0 > 1e-4 && t0 <= t1 && t0 < best) { best = t0; hit = b; ax = k; }
  }
  return hit && { t: best, c: hit[6], ax };
}
function direct(p, n, rays) {
  const o = [0, 0, 0];
  for (const l of LAMPS) for (let i = 0; i < rays; i++) {
    const q = [l.p[0] + (R() - .5) * 2 * l.r, l.p[1], l.p[2] + (R() - .5) * 2 * l.r];
    const d = q.map((v, k) => v - p[k]), L = Math.hypot(...d), c = n ? (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / L : .5;
    if (c <= 0 || cast(...p, d[0] / L, d[1] / L, d[2] / L, L - .01)) continue;
    // Lamps throw most of their light down.
    const down = .22 + .78 * Math.max(0, d[1] / L) ** 1.4, f = c * down / (L * L + .3) / rays;
    for (let k = 0; k < 3; k++) o[k] += l.c[k] * f;
  }
  return o;
}
function sphere(n) { for (;;) { const v = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1], l = Math.hypot(...v); if (l > 1 || l < .01) continue; const u = v.map((q, i) => q / l + n[i]), m = Math.hypot(...u); if (m > .01) return u.map(q => q / m); } }
function light(p, n, rays, soft) {
  const s = p.map((v, i) => v + n[i] * .02), o = direct(s, n, soft);
  for (let i = 0; i < rays; i++) {
    const d = sphere(n), h = cast(...s, ...d, 60);
    if (!h) continue;
    const q = s.map((v, k) => v + d[k] * (h.t - .02)), m = [0, 0, 0]; m[h.ax] = -Math.sign(d[h.ax]);
    const e = direct(q, m, 1);
    // One real bounce, plus a little for all the ones after it.
    for (let k = 0; k < 3; k++) o[k] += h.c[k] * (e[k] * 1.5 + .035) / rays;
  }
  return o;
}
const out = [], put = c => c.forEach(v => out.push(Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / 4) * 255))));
const ms = meshes(); let count = 0;
const inside = p => B.some(b => p[0] > b[0] + .001 && p[0] < b[3] - .001 && p[1] > b[1] + .001 && p[1] < b[4] - .001 && p[2] > b[2] + .001 && p[2] < b[5] - .001);
for (const k in ms) { const { p, n } = ms[k]; for (let i = 0; i < p.length; i += 3) {
  const N = [n[i], n[i + 1], n[i + 2]], q = [p[i], p[i + 1], p[i + 2]];
  // Corners sunk in a wall are nudged into the room, or they would come out black.
  const s = q.map((v, a) => N[a] ? v : v); s[0] = Math.min(HALL.x1 - .02, Math.max(HALL.x0 + .02, s[0])); s[1] = Math.min(HALL.h - .02, Math.max(.02, s[1])); s[2] = Math.min(HALL.z1 - .02, Math.max(HALL.z0 + .02, s[2]));
  let t = s; if (inside(s.map((v, a) => v + N[a] * .02))) for (const [a, b] of [[.12, 0], [-.12, 0], [0, .12], [0, -.12]]) { const e = [...s]; e[0] += N[0] ? 0 : a; e[N[2] ? 1 : 2] += b; if (!inside(e.map((v, a) => v + N[a] * .02))) { t = e; break; } }
  put(light(t, N, 90, 5)); count++;
} }
for (let j = 0; j < PROBE.nz; j++) for (let i = 0; i < PROBE.nx; i++) {
  const p = [HALL.x0 + Math.min(17.9, Math.max(.1, i)), PROBE.y, HALL.z0 + Math.min(36.9, Math.max(.1, j))]; if (inside(p)) p[1] = 1.8;
  put(light(p, [0, 1, 0], 60, 4));
  const s = [0, 0, 0]; for (const n of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) light(p, n, 30, 3).forEach((v, k) => { s[k] += v / 4; }); put(s);
}
writeFileSync(new URL('../../apps/popshot/room.bin', import.meta.url), Buffer.from(out));
console.log(`${count} corners, ${out.length} bytes`);
