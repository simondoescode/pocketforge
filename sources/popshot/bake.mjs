// Works out the light in a place and saves it as apps/popshot/<place>.bin. Run: npm run bake (all, about six minutes) or node bake.mjs arcade.
// Needed again whenever a block or lamp in room.js moves.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { BLOCKS, LAMPS, FITTINGS, PAINT, PROBE, HALL, SKY, SHEET, meshes, use } from '../../apps/popshot/room.js';
const place = isMainThread ? process.argv[2] : workerData.place; if (!place) { const { execFileSync } = await import('node:child_process'); for (const p of ['range', 'arcade', 'desert']) execFileSync(process.execPath, [process.argv[1], p], { stdio: 'inherit' }); process.exit(); }
use(place);
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const B = BLOCKS.map(b => [...b.min, ...b.max, PAINT[b.mat] || (SKY ? [.4, .33, .25] : [.12, .11, .1]), !b.mat]);
let skip = null;
function cast(ox, oy, oz, dx, dy, dz, far) {
  let best = far, hit = null, ax = 0;
  const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
  for (const b of B) {
    if (skip && skip.has(b)) continue;
    let a = (b[0] - ox) * ix, c = (b[3] - ox) * ix, t0 = Math.min(a, c), t1 = Math.max(a, c), k = 0;
    a = (b[1] - oy) * iy; c = (b[4] - oy) * iy; let lo = Math.min(a, c); if (lo > t0) { t0 = lo; k = 1; } t1 = Math.min(t1, Math.max(a, c));
    a = (b[2] - oz) * iz; c = (b[5] - oz) * iz; lo = Math.min(a, c); if (lo > t0) { t0 = lo; k = 2; } t1 = Math.min(t1, Math.max(a, c));
    if (t0 > 1e-4 && t0 <= t1 && t0 < best) { best = t0; hit = b; ax = k; }
  }
  return hit && { t: best, c: hit[6], ax };
}
function direct(p, n, rays) {
  const o = [0, 0, 0];
  for (const l of LAMPS) {
    // The sun is a direction, not a place, and doesn't fade.
    if (l.kind === 'sun') { const m = Math.max(1, Math.ceil(rays / 2)); for (let i = 0; i < m; i++) { const d = l.p.map(v => v + (R() - .5) * 2 * l.r), L = Math.hypot(...d), u = d.map(v => v / L), c = n ? u[0] * n[0] + u[1] * n[1] + u[2] * n[2] : .5; if (c <= 0 || cast(...p, ...u, 90)) continue; for (let k = 0; k < 3; k++) o[k] += l.c[k] * c / m; } continue; }
    const D = Math.hypot(l.p[0] - p[0], l.p[1] - p[1], l.p[2] - p[2]); if (Math.max(...l.c) / (D * D) < .012) continue; const flat = l.kind === 'window' || l.kind === 'sign'; for (let i = 0; i < rays; i++) {
    const q = [l.p[0] + (R() - .5) * 2 * l.r, l.p[1], l.p[2] + (R() - .5) * 2 * l.r];
    const d = q.map((v, k) => v - p[k]), L = Math.hypot(...d), c = n ? (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / L : .5;
    if (c <= 0 || cast(...p, d[0] / L, d[1] / L, d[2] / L, L - .01)) continue;
    // Lamps throw most of their light down.
    const down = flat ? .7 : .22 + .78 * Math.max(0, d[1] / L) ** 1.4, f = c * down / (L * L + .3) / rays;
    for (let k = 0; k < 3; k++) o[k] += l.c[k] * f;
  } }
  return o;
}
function sphere(n) { for (;;) { const v = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1], l = Math.hypot(...v); if (l > 1 || l < .01) continue; const u = v.map((q, i) => q / l + n[i]), m = Math.hypot(...u); if (m > .01) return u.map(q => q / m); } }
// Direct sunlight is left out of what is saved: the game draws that itself, with live shadows.
function light(p, n, rays, soft) {
  const s = p.map((v, i) => v + n[i] * .02), o = soft && !SKY ? direct(s, n, soft) : [0, 0, 0];
  for (let i = 0; i < rays; i++) {
    const d = sphere(n), h = cast(...s, ...d, 60);
    if (!h) { if (SKY && d[1] > 0) for (let k = 0; k < 3; k++) o[k] += (SKY[1][k] + (SKY[0][k] - SKY[1][k]) * Math.sqrt(d[1])) * .62 / rays; continue; }
    const q = s.map((v, k) => v + d[k] * (h.t - .02)), m = [0, 0, 0]; m[h.ax] = -Math.sign(d[h.ax]);
    const e = direct(q, m, 1);
    // One real bounce, plus a little for all the ones after it.
    for (let k = 0; k < 3; k++) o[k] += h.c[k] * (e[k] * 1.5 + (SKY ? .2 : .035)) / rays;
  }
  return o;
}
/* Outdoors: light from the sky, and sunlight passed on from wall to wall up to three times, which is what fills the shade. The sun itself is
   left to the game, with live shadows. Four workers share it out. */
function open(p, n, rays, hops = 3) {
  const o = [0, 0, 0], s = p.map((v, i) => v + n[i] * .02);
  for (let i = 0; i < rays; i++) {
    let at = s, m = n, k = [1, 1, 1];
    for (let j = 0; j <= hops; j++) {
      const d = sphere(m), h = cast(...at, ...d, 60);
      if (!h) { if (d[1] > 0) { const u = Math.sqrt(d[1]), warm = Math.max(0, d[0] * LAMPS[0].p[0] + d[1] * LAMPS[0].p[1] + d[2] * LAMPS[0].p[2]) ** 6 * .5; for (let c = 0; c < 3; c++) o[c] += k[c] * (SKY[1][c] + (SKY[0][c] - SKY[1][c]) * u + warm * LAMPS[0].c[c] * .3) / rays; } break; }
      at = at.map((v, c) => v + d[c] * (h.t - .02)); m = [0, 0, 0]; m[h.ax] = -Math.sign(d[h.ax]); k = k.map((v, c) => v * h.c[c]); const e = direct(at, m, 1); for (let c = 0; c < 3; c++) o[c] += k[c] * (e[c] * 1.1 + (j === hops ? .15 : 0)) / rays;
    }
  }
  return o;
}
if (SKY) {
  const ms = meshes(), { faces, tall } = ms.sheet, inside = p => B.some(b => !b[7] && p[0] > b[0] + .001 && p[0] < b[3] - .001 && p[1] > b[1] + .001 && p[1] < b[4] - .001 && p[2] > b[2] + .001 && p[2] < b[5] - .001);
  const P = FITTINGS.solid.attributes.position, N = FITTINGS.solid.attributes.normal, M = FITTINGS.solid.attributes.mr, corner = new Float32Array(P.count * 3), px = Buffer.alloc(SHEET * tall * 3), probes = new Float32Array(PROBE.nx * PROBE.nz * 6), rows = faces.flatMap((f, i) => Array.from({ length: f.h }, (_, j) => [i, j]));
  const groups = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 12)).join() + '|' + [N.getX(i), N.getY(i), N.getZ(i)].map(v => Math.round(v * 2)).join(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); } const jobs = [...groups.values()];
  if (!isMainThread) {
    const { part, parts } = workerData; seed = 11 + part * 7919; const res = { rows: [], jobs: [], probes: [] };
    for (let r = part; r < rows.length; r += parts) { const f = faces[rows[r][0]], j = rows[r][1], n = [0, 0, 0], c = new Float32Array(f.w * 3); n[f.a] = f.s;
      for (let i = 0; i < f.w; i++) { const s = [0, 0, 0]; s[f.a] = f.at; s[f.u] = f.lo[0] + Math.min(f.size[0] - .03, Math.max(.03, f.size[0] * i / (f.w - 1))); s[f.v] = f.lo[1] + Math.min(f.size[1] - .03, Math.max(.03, f.size[1] * j / (f.h - 1))); s[0] = Math.min(HALL.x1 - .03, Math.max(HALL.x0 + .03, s[0])); s[2] = Math.min(HALL.z1 - .03, Math.max(HALL.z0 + .03, s[2])); const q = s.map((v, a) => v + n[a] * .02); c.set(inside(q) ? [-1, -1, -1] : open(s, n, 90), i * 3); }
      res.rows.push([r, c]); }
    for (let g = part; g < jobs.length; g += parts) { const i = jobs[g][0], p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)], q = p.map((v, k) => v + n[k] * .02); let deep = 0; skip = new Set(); for (const b of B) { const d = Math.min(q[0] - b[0], b[3] - q[0], q[1] - b[1], b[4] - q[1], q[2] - b[2], b[5] - q[2]); if (d > -.004) { skip.add(b); if (b[7]) deep = Math.max(deep, d); } } res.jobs.push([g, open(p, n, 40, 2).map(v => v * Math.max(.45, 1 - deep * 1.1))]); skip = null; }
    for (let k = part; k < PROBE.nx * PROBE.nz; k += parts) { const p = [Math.min(HALL.x1 - .1, Math.max(HALL.x0 + .1, HALL.x0 + k % PROBE.nx)), PROBE.y, Math.min(HALL.z1 - .1, Math.max(HALL.z0 + .1, HALL.z0 + Math.floor(k / PROBE.nx)))]; if (inside(p)) p[1] = 2.3; const s = [0, 0, 0]; for (const n of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) open(p, n, 40).forEach((v, c) => { s[c] += v / 4; }); res.probes.push([k, [...open(p, [0, 1, 0], 80), ...s]]); }
    parentPort.postMessage(res); parentPort.close();
  } else {
    const field = faces.map(f => new Float32Array(f.w * f.h * 3)), parts = 4;
    await Promise.all(Array.from({ length: parts }, (_, part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { place, part, parts } }); w.on('error', no); w.on('message', r => { for (const [q, c] of r.rows) field[rows[q][0]].set(c, rows[q][1] * faces[rows[q][0]].w * 3); for (const [g, c] of r.jobs) for (const i of jobs[g]) corner.set(c, i * 3); for (const [k, c] of r.probes) probes.set(c, k * 6); ok(); }); })));
    const code = v => Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / 4) * 255));
    faces.forEach((f, n) => { let c = field[n]; const at = (a, x, y, k) => a[(y * f.w + x) * 3 + k];
      // Spots inside another block take their light from their neighbours, then everything is smoothed a little.
      for (let pass = 0; pass < 5; pass++) { const o = c.slice(), last = pass > 2; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const here = at(c, x, y, 0); if (last ? here < 0 : here >= 0) continue; const s = [0, 0, 0]; let w = 0; for (let e = -1; e < 2; e++) for (let g = -1; g < 2; g++) { const X = x + e, Y = y + g; if (X < 0 || Y < 0 || X >= f.w || Y >= f.h || at(c, X, Y, 0) < 0) continue; const q = (e ? 1 : 2) * (g ? 1 : 2); w += q; for (let k = 0; k < 3; k++) s[k] += at(c, X, Y, k) * q; } if (w) for (let k = 0; k < 3; k++) o[(y * f.w + x) * 3 + k] = s[k] / w; } c = o; }
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) for (let k = 0; k < 3; k++) px[((f.y + y) * SHEET + f.x + x) * 3 + k] = code(at(c, x, y, k)); });
    const z = gzipSync(px, { level: 9 }), flat = Object.values(ms).reduce((n, m) => n + m.p.length, 0), bin = Buffer.concat([Buffer.alloc(flat), Buffer.from([...corner].map(code)), Buffer.from([...probes].map(code))]);
    writeFileSync(new URL(`../../apps/popshot/${place}.sheet`, import.meta.url), z); writeFileSync(new URL(`../../apps/popshot/${place}.bin`, import.meta.url), bin); console.log(`${place}: ${SHEET} x ${tall} sheet, ${z.length} bytes; ${P.count} corners (${jobs.length} worked out), ${FITTINGS.solid.index.count / 3} triangles, ${bin.length} bytes`);
  }
} else {
const out = [], put = c => c.forEach(v => out.push(Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / 4) * 255))));
const ms = meshes(); let count = 0;
const inside = p => B.some(b => p[0] > b[0] + .001 && p[0] < b[3] - .001 && p[1] > b[1] + .001 && p[1] < b[4] - .001 && p[2] > b[2] + .001 && p[2] < b[5] - .001);
for (const k in ms) { const { p, n } = ms[k]; for (let i = 0; i < p.length; i += 3) {
  const N = [n[i], n[i + 1], n[i + 2]], q = [p[i], p[i + 1], p[i + 2]];
  // Corners sunk in a wall are nudged into the room, or they would come out black.
  const s = q.map((v, a) => N[a] ? v : v); s[0] = Math.min(HALL.x1 - .02, Math.max(HALL.x0 + .02, s[0])); s[1] = Math.min(HALL.h - .02, Math.max(.02, s[1])); s[2] = Math.min(HALL.z1 - .02, Math.max(HALL.z0 + .02, s[2]));
  let t = s; if (inside(s.map((v, a) => v + N[a] * .02))) for (const [a, b] of [[.12, 0], [-.12, 0], [0, .12], [0, -.12]]) { const e = [...s]; e[0] += N[0] ? 0 : a; e[N[2] ? 1 : 2] += b; if (!inside(e.map((v, a) => v + N[a] * .02))) { t = e; break; } }
  put(light(t, N, 160, 0)); count++;
} }
// Machines are detailed, but only their outer blocks cast shadows. A corner inside its own block ignores that block, and leans on
// how deep it sits to stay darker than the front.
if (FITTINGS) { const p = FITTINGS.solid.attributes.position, n = FITTINGS.solid.attributes.normal, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const P = [p.getX(i), p.getY(i), p.getZ(i)], N = [n.getX(i), n.getY(i), n.getZ(i)], key = P.map(v => v.toFixed(2)).join() + N.map(v => v.toFixed(1)).join(); let c = seen.get(key);
    if (!c) { const q = P.map((v, k) => v + N[k] * .02); let deep = 0; skip = new Set(); for (const b of B) { const d = Math.min(q[0] - b[0], b[3] - q[0], q[1] - b[1], b[4] - q[1], q[2] - b[2], b[5] - q[2]); if (d > -.004) { skip.add(b); if (b[7]) deep = Math.max(deep, d); } } c = light(P, N, 48, 3).map(v => v * Math.max(.3, 1 - deep * 1.3)); skip = null; seen.set(key, c); }
    put(c); count++;
  } }
const clampX = i => Math.min(HALL.x1 - .1, Math.max(HALL.x0 + .1, HALL.x0 + i)), clampZ = j => Math.min(HALL.z1 - .1, Math.max(HALL.z0 + .1, HALL.z0 + j));
for (let j = 0; j < PROBE.nz; j++) for (let i = 0; i < PROBE.nx; i++) {
  const p = [clampX(i), PROBE.y, clampZ(j)]; if (inside(p)) p[1] = 2.3;
  put(light(p, [0, 1, 0], 60, 4));
  const s = [0, 0, 0]; for (const n of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) light(p, n, 30, 3).forEach((v, k) => { s[k] += v / 4; }); put(s);
}
// Indoors, what each lamp lights directly goes on the fine sheet, with soft-edged shadows.
if (!SKY) {
  const { faces, tall } = ms.sheet, px = Buffer.alloc(SHEET * tall * 3);
  for (const f of faces) {
    const N = [0, 0, 0]; N[f.a] = f.s; let c = new Float32Array(f.w * f.h * 3);
    for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) {
      const s = [0, 0, 0]; s[f.a] = f.at + f.s * .02; s[f.u] = f.lo[0] + Math.min(f.size[0] - .015, Math.max(.015, f.size[0] * i / (f.w - 1))); s[f.v] = f.lo[1] + Math.min(f.size[1] - .015, Math.max(.015, f.size[1] * j / (f.h - 1)));
      s[0] = Math.min(HALL.x1 - .02, Math.max(HALL.x0 + .02, s[0])); s[1] = Math.min(HALL.h - .02, Math.max(.02, s[1])); s[2] = Math.min(HALL.z1 - .02, Math.max(HALL.z0 + .02, s[2]));
      c.set(inside(s) ? [0, 0, 0] : direct(s, N, 12), (j * f.w + i) * 3);
    }
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(c.length), at = (x, y, k) => c[(Math.min(f.h - 1, Math.max(0, y)) * f.w + Math.min(f.w - 1, Math.max(0, x))) * 3 + k]; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) for (let k = 0; k < 3; k++) o[(y * f.w + x) * 3 + k] = at(x - dx, y - dy, k) * .25 + at(x, y, k) * .5 + at(x + dx, y + dy, k) * .25; c = o; }
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) for (let k = 0; k < 3; k++) px[((f.y + y) * SHEET + f.x + x) * 3 + k] = Math.min(255, Math.round(Math.sqrt(c[(y * f.w + x) * 3 + k] / 4) * 255));
  }
  const z = gzipSync(px, { level: 9 }); writeFileSync(new URL(`../../apps/popshot/${place}.sheet`, import.meta.url), z); console.log(`${place}: ${SHEET} x ${tall} sheet, ${z.length} bytes`);
}
writeFileSync(new URL(`../../apps/popshot/${place}.bin`, import.meta.url), Buffer.from(out));
console.log(`${place}: ${count} corners, ${out.length} bytes`);
}
