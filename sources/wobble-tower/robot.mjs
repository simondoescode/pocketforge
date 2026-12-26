// A robot stacks hundreds of towers and says where they fall.
// node robot.mjs [towers] [aim error in metres]
import { main, spread } from './par.mjs';
import { Tower } from '../../apps/wobble-tower/sim.js';
import { KINDS, offer } from '../../apps/wobble-tower/items.js';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const norm = r => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
// Put one item on and wait. Returns 'stands', 'slip' or 'collapse'.
export function place(T, kind, x, a) { T.release(kind, x, T.top() + 1.5, a); let v; while ((v = T.verdict()) === 'falling') T.step(); if (v !== 'collapse') T.settle(); return v; }
export function play(seed, err = 0.2, most = 30, all = false) {
  const r = rng(seed), T = new Tower(r); let slips = 0, recent = [];
  for (let n = 1; n <= most; n++) {
    let kind; if (all) kind = KINDS[Math.floor(r() * KINDS.length)]; else { const o = offer(T.items.length, recent, r); recent = [...recent, ...o].slice(-6); kind = o[r() < 0.6 ? 0 : 1]; }
    const v = place(T, kind, norm(r) * err, 0); if (v === 'slip') slips++; if (v === 'collapse') return { n, slips, kind };
  }
  return { n: most + 1, slips };
}
if (main && process.argv[1]?.endsWith('robot.mjs')) {
  const N = +(process.argv[2] || 200), err = +(process.argv[3] || 0.2), t0 = Date.now(), mean = L => L.sort((a, b) => a - b)[L.length >> 1];
  for (const [name, all] of [['any item', true], ['offered items', false]]) {
    const R = await spread(import.meta.url, 'play', N, err, 30, all), n = R.map(q => q.n), by = {}; R.forEach(q => { if (q.kind) by[q.kind] = (by[q.kind] || 0) + 1; });
    console.log(`${name}: typical fall on item ${mean([...n])}, past 15: ${Math.round(100 * n.filter(v => v > 15).length / N)}%, past 20: ${Math.round(100 * n.filter(v => v > 20).length / N)}%, slips per tower ${(R.reduce((s, q) => s + q.slips, 0) / N).toFixed(1)}`, by);
  }
  console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
