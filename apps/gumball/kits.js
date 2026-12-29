// Body kit parts, bolted on by carbody.js while it builds a car. All in metres, and all worked out from the car's own lines, so every part fits every car:
// d is how far back from the nose, h the height above the road, z how far out from the middle.
import * as T from './vendor/three.js';
import { box as soft, ball, tube as pipe, ring, coarse } from './shapes.js';
const box = (w, h, d, r) => soft(w, h, d, r, coarse.close ? 2 : 1), tube = (a, b, h, n) => pipe(a, b, h, coarse.close ? n : Math.ceil(n * 0.55));
const BLACK = '#0d0f12', INK = '#050607', STEEL = '#c9d0d8', H = Math.PI / 2, up = [0, 0, 0], across = [H, 0, 0];

// Where things go on this car. A van or a hatchback carries its wing on the roof, and a car with its engine behind has no long bonnet.
function plan(c) {
  const { S, L, top, roof, wide } = c, c0 = S.roof[0][0], c1 = S.roof.at(-1)[0], hatch = !S.open && c1 > L - 0.62 && roof(c1 - 0.42) > top(c1 - 0.42) + 0.16 && !S.monster, short = c0 < 1, back = hatch ? c1 - 0.42 : L - 0.32, deck = hatch ? roof(back) : top(back);
  const lid = short && !hatch && !S.open ? c0 + 0.62 : Math.max(0.32, c0 - 0.72), on = short && !hatch && !S.open ? roof : top;
  return { c0, c1, hatch, short, back, deck, lid, on, end: hatch ? c1 - 0.06 : L - 0.02, span: hatch ? S.cab.at(-1)[1] * 1.7 : wide(L - 0.2) * 1.84 };
}
// Points to look at and to tap in the garage: [d, h, z].
export function spots(c) {
  const { L, top, wide, S, low } = c, p = plan(c); return { front: [0.05, low + 0.16, 0], bonnet: [p.lid + 0.15, p.on(p.lid + 0.15) + 0.03, 0], sides: [L / 2, low + 0.1, wide(L / 2)], wing: [p.back + 0.1, p.deck + 0.06, 0], back: [L - 0.03, low + 0.2, 0], wheels: [S.foh, S.r, wide(S.foh)], sticker: [L * 0.48, top(L * 0.48) - 0.3, wide(L / 2)] };
}
const slope = (d0, h0, d1, h1, t = 0.014) => [[d0, h0], [d1, h1], [d1, h1 + t], [d0 + 0.01, h0 + t]];

const PARTS = {
  front: {
    lip(c) { const w = c.wide(0.12) * 1.86; c.blade(slope(-0.07, c.low + 0.035, 0.4, c.low + 0.02, 0.022), w, BLACK, 'trim', 0.01, 0, 0); for (const k of [1, -1]) c.add('trim', box(0.22, 0.09, 0.02, 0.006), BLACK, [0.12, c.low + 0.075, k * w * 0.48]); },
    splitter(c) {
      const f = c.low + 0.02, w = c.wide(0.2) * 2; c.blade(slope(-0.17, f, 0.5, f, 0.024), w, BLACK, 'trim', 0.02, 0, 0); c.blade(slope(-0.178, f + 0.004, -0.15, f + 0.004, 0.016), w * 0.98, '#d3122a', 'paintw', 0.005, 0, 0);
      for (const k of [1, -1]) { c.blade([[-0.12, f], [0.34, f], [0.34, f + 0.2], [0.1, f + 0.16]], 0.016, BLACK, 'trim', 0.02, 0, 0, k * w * 0.485); c.add('metal', tube(0.009, 0.009, 0.24, 8), STEEL, [-0.055, f + 0.11, k * 0.34], [0, 0, 0.5]); }
      const z = c.wide(0.45) + 0.015; for (const [d, h] of [[0.2, f + 0.28], [0.26, f + 0.4]]) c.blade(slope(d, h, d + 0.32, h + 0.075, 0.01), 0.13, BLACK, 'trim', 0.02, z, 0);
    },
    lamps(c) { const h = c.top(0.05) * 0.74; c.add('metal', tube(0.018, 0.018, c.wide(0.2) * 1.5, 10), '#2a2d32', [-0.07, h - 0.1, 0], across); for (const z of [0.2, -0.2, 0.55, -0.55]) { c.add('trim', tube(0.115, 0.095, 0.09, 24), BLACK, [-0.1, h, z], [0, 0, H]); c.add('metal', ring(0.11, 0.012, 24), STEEL, [-0.147, h, z], [0, H, 0]); c.add('glow', tube(0.1, 0.1, 0.008, 24), '#ffe9b0', [-0.148, h, z], [0, 0, H]); } },
    bar(c) {
      const lo = c.low + 0.1, hi = c.top(0.05) + 0.02, w = c.wide(0.2), t = (l, at, turn, r = 0.028) => c.add('metal', tube(r, r, l, 14), STEEL, at, turn); for (const h of [lo + 0.05, (lo + hi) / 2]) t(w * 1.66, [-0.13, h, 0], across); t(w * 1.1, [-0.13, hi, 0], across);
      for (const k of [1, -1]) { t(hi - lo, [-0.13, (hi + lo) / 2, k * w * 0.55], up); c.add('metal', ball(0.03, 12), STEEL, [-0.13, hi, k * w * 0.55]); c.add('metal', ball(0.028, 12), STEEL, [-0.13, lo + 0.05, k * w * 0.83]); c.add('metal', ball(0.028, 12), STEEL, [-0.13, (lo + hi) / 2, k * w * 0.83]); t(0.2, [-0.03, lo + 0.05, k * w * 0.55], [0, 0, H]); }
    },
  },
  sides: {
    skirts(c) { const a = c.axles[0] + c.arch + 0.02, b = c.axles[1] - c.arch - 0.02, z = c.wide((a + b) / 2) - 0.035, f = c.low; c.blade([[a, f - 0.01], [b, f - 0.01], [b, f + 0.13], [b - 0.16, f + 0.075], [a + 0.02, f + 0.045]], 0.13, BLACK, 'trim', 0.012, z, 0); c.blade(slope(a + 0.04, f + 0.012, b - 0.03, f + 0.012, 0.012), 0.012, '#d3122a', 'paintw', 0.003, z + 0.064, 0); },
    // Bolted-on arches: a wide lip round each wheel that runs back into the body.
    wide(c) {
      PARTS.sides.skirts(c); const n = 26; for (const [i, a] of c.axles.entries()) {
        const row = []; for (let j = 0; j <= n; j++) { const g = -0.12 + j / n * (Math.PI + 0.24), at = (r, out) => { const d = Math.max(0.05, Math.min(c.L - 0.05, a - Math.cos(g) * r)), h = Math.max(c.low + 0.01, Math.min(c.top(d) - 0.03, c.hub + Math.sin(g) * r)), p = c.on('side', d, h); return [p[0], h, p[2] + out]; }; const z = at(c.arch + 0.03, 0)[2], q = at(c.arch, 0), m = at(c.arch + 0.075, 0); row.push([at(c.arch + 0.2, 0.003), at(c.arch + 0.15, 0.05), [m[0], m[1], z + 0.085], [q[0], q[1], z + 0.08], [q[0], q[1], z - 0.05]]); }
        for (const k of [1, -1]) { const t = [], f = p => [p[0], p[1], p[2] * k]; for (let j = 0; j < n; j++) for (let q = 0; q < 4; q++) { const [A, B, C, D] = [row[j][q], row[j + 1][q], row[j][q + 1], row[j + 1][q + 1]].map(f); t.push([A, B, C], [B, D, C]); } c.put('paintw', t, c.paintC, [0, 0, k]); for (let j = 3; j < n - 1; j += 4) { const p = row[j][1]; c.list.metal.push(ballAt(c, [p[0], p[1], (p[2] + 0.006) * k])); } }
      }
    },
    flaps(c) { for (const a of c.axles) { const d = Math.min(c.L - 0.1, a + c.arch + 0.02), lo = 0.05, hi = c.low + 0.16; for (const k of [1, -1]) c.add('paintw', box(0.018, hi - lo, 0.27, 0.006), '#d3122a', [d, (hi + lo) / 2, k * (c.wide(a) - 0.1)], [0, 0, -0.12]); } },
  },
  bonnet: {
    scoop(c, p) { const b = p.on, d = p.lid; c.blade([[d, b(d) - 0.03], [d + 0.045, b(d) + 0.095], [d + 0.18, b(d + 0.18) + 0.1], [d + 0.62, b(d + 0.62) - 0.02]], 0.46, p.on === c.roof ? c.S.cabC || c.paintC : c.paintC, 'paintw', 0.03, 0, 0); c.blade([[d - 0.012, b(d) + 0.012], [d + 0.024, b(d) + 0.08], [d + 0.05, b(d) + 0.08], [d + 0.03, b(d) + 0.012]], 0.38, INK, 'trim', 0.01, 0, 0); },
    vents(c, p) { const d = p.short ? 0.42 : p.lid - 0.12, w = c.wide(d) * 0.3; for (const k of [1, -1]) for (let i = 0; i < 4; i++) { const x = d + i * 0.085; c.line('top', [[x + 0.02, k * w], [x, k * (w + 0.26)]], 0.05, INK, { one: true, lift: 0.006 }); c.line('top', [[x + 0.052, k * w], [x + 0.032, k * (w + 0.26)]], 0.012, c.paintC, { kind: 'paintw', one: true, lift: 0.016 }); } },
    // A supercharger through the bonnet, with its belt and eight throats.
    blower(c, p) {
      const d = p.short && !p.hatch ? c.axles[1] - 0.25 : p.lid + 0.18, b = Math.max(c.top(d), p.short && !p.hatch && !c.S.open ? c.roof(d) : 0) - 0.02, m = '#d5dae0'; c.add('trim', box(0.62, 0.05, 0.5, 0.02), INK, [d, b + 0.02, 0]); c.add('metal', box(0.5, 0.17, 0.32, 0.03), m, [d, b + 0.11, 0]); for (let i = 0; i < 7; i++) c.add('metal', box(0.02, 0.185, 0.345, 0.004), '#9aa1aa', [d - 0.2 + i * 0.066, b + 0.11, 0]);
      c.add('metal', box(0.4, 0.04, 0.3, 0.01), '#7c838c', [d, b + 0.215, 0]); c.add('paintw', box(0.4, 0.13, 0.36, 0.035), '#d3122a', [d + 0.02, b + 0.3, 0]); for (const z of [-0.11, 0, 0.11]) c.add('trim', tube(0.045, 0.045, 0.02, 18), INK, [d - 0.185, b + 0.3, z], [0, 0, H]);
      c.add('metal', tube(0.075, 0.075, 0.05, 22), m, [d - 0.3, b + 0.13, 0], [0, 0, H]); c.add('trim', tube(0.083, 0.083, 0.032, 22), INK, [d - 0.3, b + 0.13, 0], [0, 0, H]); c.add('trim', box(0.03, 0.14, 0.15, 0.004), INK, [d - 0.3, b + 0.05, 0]);
    },
  },
  wing: {
    duck(c, p) { const b = p.hatch ? c.roof : c.top, a = p.back - 0.12, e = p.end; c.blade([[a, b(a) - 0.03], [a, b(a) + 0.004], [e - 0.06, b(p.back) + 0.075], [e + 0.05, b(p.back) + 0.13], [e + 0.055, b(p.back) + 0.115], [e, b(p.back) - (p.hatch ? 0 : 0.05)]], p.span * 0.9, p.hatch ? c.S.cabC || c.paintC : c.paintC, 'paintw', 0.02, 0, 0.03); },
    gt(c, p, high = 0.3, color = BLACK) {
      const d = p.back + (p.hatch ? 0.18 : 0.1), h = p.deck + (p.hatch ? high * 0.62 : high), w = p.span; c.blade([[d - 0.17, h - 0.03], [d - 0.05, h - 0.022], [d + 0.17, h + 0.035], [d + 0.17, h + 0.052], [d - 0.03, h + 0.018], [d - 0.16, h]], w, color, color === BLACK ? 'trim' : 'paintw', 0.015, 0, 0); c.blade(slope(d + 0.15, h + 0.05, d + 0.18, h + 0.085, 0.01), w * 0.98, BLACK, 'trim', 0.004, 0, 0);
      c.blade([[d - 0.2, h - 0.1], [d + 0.2, h - 0.07], [d + 0.21, h + 0.1], [d - 0.16, h + 0.05]], 0.016, c.paintC, 'paintw', 0.03, w / 2, 0); c.blade([[d - 0.1, p.deck - 0.05], [d + 0.03, p.deck - 0.05], [d + 0.09, h - 0.005], [d - 0.03, h - 0.02]], 0.022, BLACK, 'trim', 0.012, w * 0.27, 0);
    },
    twin(c, p) { PARTS.wing.gt(c, p, 0.27); const d = p.back + (p.hatch ? 0.22 : 0.14), h = p.deck + (p.hatch ? 0.36 : 0.47); c.blade([[d - 0.14, h - 0.02], [d + 0.15, h + 0.045], [d + 0.15, h + 0.06], [d - 0.13, h + 0.004]], p.span, c.paintC, 'paintw', 0.015, 0, 0); c.blade([[d - 0.18, h - 0.25], [d + 0.16, h - 0.22], [d + 0.19, h + 0.09], [d - 0.13, h + 0.05]], 0.016, BLACK, 'trim', 0.03, p.span / 2 + 0.012, 0); },
  },
  back: {
    diffuser(c) { const { L, low, wide } = c, w = wide(L - 0.12) * 1.5; c.blade([[L - 0.6, low - 0.01], [L + 0.05, low + 0.11], [L + 0.05, low + 0.13], [L - 0.6, low + 0.03]], w, BLACK, 'trim', 0.02, 0, 0); for (const z of [0, 0.14, 0.28, 0.42]) c.blade([[L - 0.5, low - 0.03], [L + 0.03, low - 0.01], [L + 0.09, low + 0.12], [L - 0.4, low + 0.05]], 0.015, z === 0.28 ? '#d3122a' : BLACK, z === 0.28 ? 'paintw' : 'trim', 0.02, z, 0); },
    quad(c) { const h = c.low + 0.17, z = c.wide(c.L - 0.1) * 0.62; c.mid('back', [[0, h - 0.1], [z + 0.12, h - 0.1], [z + 0.14, h + 0.09], [0, h + 0.09]], BLACK, { kind: 'trim', lift: 0.02 }); for (const q of [z, z - 0.15]) c.pipe(q, h, 0.062, '#e3e8ee', 0.09); },
    sidepipes(c) { const a = c.axles[0] + c.arch + 0.05, b = c.axles[1] - c.arch - 0.04, z = c.wide((a + b) / 2) + 0.03, h = c.low + 0.05; for (const k of [1, -1]) { c.add('metal', tube(0.055, 0.055, b - a, 20), STEEL, [(a + b) / 2, h, k * z], [0, 0, H]); c.add('trim', tube(0.044, 0.044, b - a + 0.006, 18), INK, [(a + b) / 2, h, k * z], [0, 0, H]); for (let i = 0; i < 4; i++) c.add('metal', tube(0.028, 0.028, 0.24, 12), STEEL, [a + 0.1 + i * 0.13, h + 0.07, k * (z - 0.07)], [k * -0.7, 0, -0.5]); } },
  },
};
const ballAt = (c, at) => { const g = ball(0.014, 8); return c.P(g, STEEL, at, up, [1, 1, 0.6]); };
export function bolt(c, kit) {
  // On the road nobody sees the rounded edges, so there they are plain.
  if (!coarse.close) { const blade = c.blade; c = { ...c, blade: (pts, w, color, kind, round, z, droop) => { const was = coarse.on; coarse.on = true; blade(pts, w, color, kind, 0, z, droop); coarse.on = was; } }; }
  const p = plan(c); for (const slot of Object.keys(PARTS)) PARTS[slot][kit[slot]]?.(c, p); }
// The car's own spoiler comes off when a new one goes on.
export const inTheWay = (c, pts) => { const d = Math.max(...pts.map(p => p[0])), h = Math.max(...pts.map(p => p[1])), lo = Math.min(...pts.map(p => p[0])); return d > c.L - 0.95 && lo > c.L * 0.6 && h > c.top(Math.min(c.L, d)) - 0.1; };
