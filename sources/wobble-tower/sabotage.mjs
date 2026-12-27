// The towers are kept in the temp folder, so only the first run is slow. Delete that file after changing items or stacking.
// How often each sabotage fells a robot-built tower of 6, 12 and 15 items. The target is about 5%, 20% and 30%.
// node sabotage.mjs [towers] [name=value ...]   for example: node sabotage.mjs 140 only=gust "gust=6,3;12,1.5;15,1"
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { main, spread } from './par.mjs';
import { Tower, TUNE, FORCE, HZ } from '../../apps/wobble-tower/sim.js';
import { offer } from '../../apps/wobble-tower/items.js';
import { place, rng } from './robot.mjs';
const KEPT = tmpdir() + '/wobble-towers.json';
const SIZES = [6, 12, 15];
// Standing towers of each size from one seed, or null where it fell first.
export function towers(seed) { const r = rng(seed), T = new Tower(r), out = {}; let recent = [], good = T.save(); for (let tries = 0; tries < 60 && T.items.length < 15; tries++) { const o = offer(T.items.length, recent, r); recent = [...recent, ...o].slice(-6); const g = Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r()); if (place(T, o[r() < 0.6 ? 0 : 1], g * 0.13, 0) === 'collapse') { T.load(good); continue; } good = T.save(); if (SIZES.includes(T.items.length)) out[T.items.length] ??= T.save(); } return out; }
export function job(seed, set) {
  Object.assign(TUNE, set.TUNE); Object.assign(FORCE, set.FORCE); const S = JSON.parse(readFileSync(KEPT))[seed - 1], out = {};
  for (const n of SIZES) if (S[n]) {
    const go = (name, fn) => { if (set.only && !set.only.includes(name)) return; const r = rng(seed * 31 + n), T = new Tower(r); T.load(S[n]); fn(T, r); for (let i = 0; i < 7 * HZ && T.fallen.size < 2; i++) T.step(); (out[name] ??= {})[n] = T.fallen.size > 1 ? 1 : T.fallen.size ? 0.001 : 0; };
    const spot = (T, r, deep) => { const it = T.items[Math.max(0, T.items.length - 1 - Math.floor(r() * deep))], p = it.body.getPosition(); return [p.x, p.y]; };
    go('shoe', (T, r) => T.shoe(...spot(T, r, 4), r() < 0.5 ? 1 : -1)); go('gust', (T, r) => T.gust(r() < 0.5 ? 1 : -1)); go('pigeon', (T, r) => T.pigeon(spot(T, r, 1)[0] + (r() - 0.5) * 0.8));
    const drop = grease => (T, r) => { const o = offer(n, [], r), g = Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r()); T.release(o[r() < 0.6 ? 0 : 1], spot(T, r, 1)[0] * 0.5 + g * 0.15, T.top() + 1.4, 0, grease); };
    go('plain drop', drop(0)); go('greased drop', drop(TUNE.grease)); go('swapped drop', (T, r) => { const L = ['piano', 'horse', 'ball', 'cat'], g = r() - 0.5; T.release(L[Math.floor(r() * 4)], spot(T, r, 1)[0] * 0.5 + g * 0.4, T.top() + 1.4, 0); });
  }
  return out;
}
if (main) {
  const N = +(process.argv[2] || 100), set = { TUNE: {}, FORCE: {} }; for (const a of process.argv.slice(3)) { const [k, v] = a.split('='); if (k === 'only') set.only = v.split(','); else if (v.includes(',')) set.FORCE[k] = v.split(';').map(q => q.split(',').map(Number)); else set.TUNE[k] = +v; }
  if (!existsSync(KEPT) || JSON.parse(readFileSync(KEPT)).length < N) writeFileSync(KEPT, JSON.stringify(await spread(import.meta.url, 'towers', N)));
  const R = await spread(import.meta.url, 'job', N, set), names = Object.keys(R.find(q => Object.keys(q).length) || {});
  for (const k of names) console.log(k.padEnd(13), SIZES.map(n => { const L = R.map(q => q[k]?.[n]).filter(v => v !== undefined); return `${n}: ${String(Math.round(100 * L.filter(v => v === 1).length / L.length)).padStart(3)}% (+${Math.round(100 * L.filter(v => v === 0.001).length / L.length)}% lose one, of ${L.length})`; }).join('   '));
}
