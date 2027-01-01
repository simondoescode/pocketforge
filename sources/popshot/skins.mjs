// Paints the surfaces of Saffron Yard: a colour picture and a bump picture (as a normal map) for each, saved as apps/popshot/skin-*.webp.
// Run: node skins.mjs [kind]. Needs Playwright, which does the saving. Each picture repeats without a seam.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), out = new URL('../../apps/popshot/', import.meta.url), N = 1024;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647 - 61); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, px, py, s) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (e, f) => hash(((e % px) + px) % px, ((f % py) + py) % py, s); return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
/** Layers of noise, 0 to 1. u, v run 0 to 1 across the picture. */
const fbm = (u, v, fx, fy, n, s, keep = .5) => { let t = 0, a = 1, w = 0; for (let o = 0; o < n; o++) { t += a * noise(u * fx, v * fy, fx, fy, s + o); w += a; a *= keep; fx *= 2; fy *= 2; } return t / w; };
/** Distance to the nearest and next nearest of scattered points, and which point it was. */
const cells = (u, v, f, s) => { const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let e = -1; e < 2; e++) for (let g = -1; g < 2; g++) { const p = ((i + e) % f + f) % f, q = ((j + g) % f + f) % f, d = Math.hypot(i + e + hash(p, q, s) - x, j + g + hash(p, q, s + 1) - y); if (d < a) { b = a; a = d; id = hash(p, q, s + 2); } else if (d < b) b = d; } return [a, b, id]; };
/** A wall of blocks: how far in from the block's edge, and a number of its own for each block. */
const blocks = (u, v, rows, per, gap, s, wob = 0) => { const y = v * rows, r = Math.floor(y), n = per, off = (r % 2) * .5 + (hash(r, 3, s) - .5) * .3, x = ((u * n + off) % n + n) % n, c = Math.floor(x), dx = Math.min(x - c, 1 - x + c) * rows / n * (1), dy = Math.min(y - r, 1 - y + r), e = Math.min(dx, dy); return [e - gap, hash(c, r, s + 5), x - c, y - r]; };
const KINDS = {
  // Lime plaster, trowelled by hand, cracked, and fallen off in places to show mud brick.
  plaster(u, v) {
    const wu = u + (fbm(u, v, 5, 5, 4, 90) - .5) * .05, wv = v + (fbm(u, v, 5, 5, 4, 95) - .5) * .05, big = fbm(u, v, 3, 3, 6, 11, .55), trowel = fbm(u, v, 9, 22, 4, 31), grain = fbm(u, v, 128, 128, 3, 41);
    const lost = step(.635, .65, big + (fbm(u, v, 30, 30, 3, 51) - .5) * .09), lip = step(.6, .635, big) * (1 - lost), near = step(.5, .64, big);
    const [a, b] = cells(wu, wv, 5, 61), crack = (1 - step(.004, .014, b - a)) * step(.53, .62, fbm(u, v, 4, 4, 3, 71)) * (1 - lost), hair = (() => { const [c, d] = cells(wu * 1, wv * 1, 17, 64); return (1 - step(.01, .04, d - c)) * near * (1 - lost); })();
    const [e, id] = blocks(u + (fbm(u, v, 20, 20, 2, 15) - .5) * .008, v + (fbm(u, v, 20, 20, 2, 17) - .5) * .008, 30, 12, .1, 7), brick = step(0, .12, e);
    let h = .72 + (trowel - .5) * .13 + (big - .5) * .1 + (grain - .5) * .035 + lip * .05 - crack * .1 - hair * .08, c = mix([.9, .885, .86], [1, .99, .965], clamp(trowel * 1.5 - .3)); c = mix(c, [.82, .75, .66], near * .45); c = c.map(q => q * (.95 + grain * .1)); c = mix(c, [.5, .43, .37], Math.max(crack * .42, hair * .3));
    if (lost > 0) { const hb = .36 + brick * .13 + (fbm(u, v, 60, 60, 3, 21) - .5) * .12, cb = mix([.6, .5, .4], mix([.74, .54, .39], [.86, .66, .47], id), brick).map(q => q * (.8 + grain * .36)); h = lerp(h, hb, lost); c = mix(c, cb, lost); }
    return [h, c];
  },
  // Cut sandstone in uneven courses, worn round at the edges.
  stone(u, v) {
    const wu = u + (fbm(u, v, 12, 12, 3, 5) - .5) * .008, wv = v + (fbm(u, v, 12, 12, 3, 9) - .5) * .008, [e, id, , ] = blocks(wu, wv, 8, 4, .004, 23), grain = fbm(u, v, 90, 90, 4, 41), pit = fbm(u, v, 34, 34, 4, 46, .6), layer = fbm(u, v, 5, 60, 4, 48), face = step(0, .05 + id * .04, e + (pit - .5) * .04), hole = step(.7, .78, pit) * face;
    const h = .42 + face * (.33 + (id - .5) * .14) + (grain - .5) * .09 + (layer - .5) * .08 * face - hole * .2; let c = mix([.8, .76, .7], [1, .95, .86], id); if (id > .8) c = mix(c, [.92, .78, .62], .6); c = c.map((q, i) => q * (.84 + layer * .22 + (grain - .5) * .2)); c = mix([.78, .68, .54], c, face); c = mix(c, [.66, .56, .45], hole * .5); return [h, c];
  },
  // Flagstones, each a little higher or lower than the next, with sand in the joints.
  paving(u, v) {
    const wu = u + (fbm(u, v, 9, 9, 3, 5) - .5) * .012, wv = v + (fbm(u, v, 9, 9, 3, 9) - .5) * .012, [e, id] = blocks(wu, wv, 6, 4, .02, 83), grain = fbm(u, v, 110, 110, 3, 41), pit = fbm(u, v, 26, 26, 5, 46, .6), face = step(0, .05, e + (pit - .5) * .05), [a, b, n] = cells(wu, wv, 6, 101), crack = (1 - step(.01, .03, b - a)) * step(.84, .88, id) * face;
    const h = .32 + face * (.4 + (id - .5) * .12) + (pit - .5) * .14 + (grain - .5) * .05 - crack * .2; let c = mix([.78, .76, .73], [1, .97, .92], id); if (id < .16) c = [.84, .74, .64]; c = c.map(q => q * (.78 + pit * .36 + (grain - .5) * .16)); c = mix([.92, .76, .56], c, face); c = mix(c, [.5, .43, .35], crack * .7); return [h, c];
  },
  // Trodden sand: soft ripples, scuffs and small stones.
  sand(u, v) {
    const big = fbm(u, v, 4, 4, 5, 11), w = fbm(u, v, 3, 3, 4, 13), ripple = Math.sin((v * 22 + w * 5 + Math.sin(u * 6.2832) * .35) * 6.2832) * .5 + .5, calm = step(.42, .6, fbm(u, v, 3, 3, 3, 19)), grain = fbm(u, v, 200, 200, 2, 41, .8), scuff = fbm(u, v, 26, 26, 4, 46), [a, , id] = cells(u, v, 44, 7), [a2, , id2] = cells(u, v, 110, 27), peb = id > .86 ? 1 - step(.12, .2 + id * .08, a) : 0, grit = id2 > .8 ? 1 - step(.15, .3, a2) : 0;
    const h = .4 + (big - .5) * .22 + ripple * .035 * calm + (scuff - .5) * .17 * (1.3 - calm) + (grain - .5) * .04 + peb * .14 + grit * .04; let c = mix([.86, .82, .76], [1, .98, .94], clamp(big * 1.6 - .3)).map(q => q * (.86 + scuff * .18 + (grain - .5) * .24 + (ripple - .5) * .04 * calm)); c = mix(c, mix([.6, .54, .48], [.86, .82, .78], id * 7 % 1), peb * .9); c = mix(c, [.68, .6, .52], grit * .5); return [h, c];
  },
  // Rough-sawn boards, greyed by the sun, with nails at the ends.
  planks(u, v) {
    const r = Math.floor(v * 10), id = hash(r, 1, 77), y = v * 10 - r, off = hash(r, 2, 77), x = (u * 2 + off) % 1, e = Math.min(y, 1 - y), end = Math.min(x, 1 - x) * 11, gap = step(.02, .07, Math.min(e, end * .6)), warp = (fbm(u, v, 3, 20, 3, 5 + r) - .5), g = fbm(u, v + warp * .03, 5, 130, 4, 60, .6), ring = Math.sin((y * 5 + fbm(u, v, 4, 10, 3, 15) * 9 + id * 9) * 3) * .5 + .5, split = step(.72, .78, fbm(u, v, 4, 90, 3, 33)), nail = 1 - step(.1, .16, Math.hypot(end - .5, (Math.abs(y - .5) - .25) * 1.1));
    const h = .2 + gap * (.5 + (id - .5) * .1) + (g - .5) * .2 + (ring - .5) * .05 - split * .2 + nail * .1; let c = mix([.66, .55, .44], [.98, .84, .68], id).map((q, i) => q * (.66 + g * .5 + ring * .12)); c = mix(c, [.7, .68, .66], (1 - ring) * .18); c = mix([.16, .11, .08], c, gap); c = mix(c, [.2, .14, .1], split * .7); c = mix(c, [.2, .16, .14], nail); return [h, c];
  },
  // Fine plain wear for the small things: pots, trims, cloth and timber take their own colour on top.
  grit(u, v) { const a = fbm(u, v, 6, 6, 6, 3, .6), g = fbm(u, v, 150, 150, 2, 41, .8), s = fbm(u, v, 24, 24, 4, 9), chip = step(.64, .7, s); const h = .5 + (a - .5) * .25 + (g - .5) * .06 - chip * .12; const q = .84 + (a - .5) * .5 + (g - .5) * .14 - chip * .12; return [h, [q, q * .99, q * .975]]; },
};
const BUMP = { plaster: 7, stone: 9, paving: 8, sand: 7, planks: 7, grit: 5 }, b = await chromium.launch(), p = await b.newPage();
for (const k of process.argv[2] ? process.argv[2].split(',') : Object.keys(KINDS)) {
  const n = k === 'grit' ? 512 : N, h = new Float32Array(n * n), c = Buffer.alloc(n * n * 3), m = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [e, q] = KINDS[k](x / n, y / n), i = y * n + x; h[i] = e; for (let j = 0; j < 3; j++) c[i * 3 + j] = clamp(q[j]) * 255; }
  // Hollows gather shade, which a flat picture would otherwise miss.
  const soft = (r) => { let s = h; for (const d of [1, n]) { const o = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let t = 0; for (let q = -r; q <= r; q++) t += d === 1 ? s[y * n + (x + q + n) % n] : s[((y + q + n) % n) * n + x]; o[y * n + x] = t / (r * 2 + 1); } s = o; } return s; }, wide = soft(7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, at = (e, f) => h[((y + f + n) % n) * n + (x + e + n) % n], s = BUMP[k] * n / 1024, dx = (at(1, 0) - at(-1, 0)) * s, dy = (at(0, 1) - at(0, -1)) * s, l = Math.hypot(dx, dy, 1), d = clamp(1 - Math.max(0, wide[i] - h[i]) * 2.6, .5, 1); for (let j = 0; j < 3; j++) c[i * 3 + j] *= d; m[i * 3] = (-dx / l * .5 + .5) * 255; m[i * 3 + 1] = (dy / l * .5 + .5) * 255; m[i * 3 + 2] = (1 / l * .5 + .5) * 255; }
  for (const [name, px, q] of [[`skin-${k}.webp`, c, .8], [`skin-${k}-n.webp`, m, .78]]) {
    const d = await p.evaluate(([s, n, q]) => { const r = atob(s), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), a = x.createImageData(n, n); for (let i = 0, j = 0; i < r.length; i += 3, j += 4) { a.data[j] = r.charCodeAt(i); a.data[j + 1] = r.charCodeAt(i + 1); a.data[j + 2] = r.charCodeAt(i + 2); a.data[j + 3] = 255; } x.putImageData(a, 0, 0); return c.toDataURL('image/webp', q); }, [px.toString('base64'), n, q]);
    const f = Buffer.from(d.split(',')[1], 'base64'); writeFileSync(new URL(name, out), f); console.log(name, f.length);
  }
}
await b.close();
