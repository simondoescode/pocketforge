// The computer plays itself, to see that a match never sticks, how tall towers get and how much the wrecking matters.
// node bot.mjs [matches] [name=value ...]   for example: node bot.mjs 24 refill=4 miss=0.1
import { main, spread } from './par.mjs';
import { Match, RULES } from '../../apps/wobble-tower/rules.js';
import { TUNE } from '../../apps/wobble-tower/sim.js';
import { Bot } from '../../apps/wobble-tower/bot.js';
import { rng } from './robot.mjs';
export function duel(seed, set = {}) {
  Object.assign(RULES, set.RULES); Object.assign(TUNE, set.TUNE); const n = set.n || 2, M = new Match({ players: Array.from({ length: n }, (_, i) => ({ name: 'ABCD'[i] })), mode: 'live', sabotage: !set.kind }, rng(seed)), bots = M.S.players.map((p, i) => new Bot(i, set.bot, rng(seed * 9 + i))), out = []; let strikes = 0, fell = 0, peak = 0, drops = 0;
  for (let t = 0; t < 60000; t++) { M.step(); peak = Math.max(peak, M.height); for (const e of M.events.splice(0)) { if (e.k === 'strike') strikes++; if (e.k === 'fell') fell++; if (e.k === 'drop') drops++; if (e.k === 'result') { out.push({ h: e.h, peak, fell, strikes, drops }); strikes = fell = peak = drops = 0; } } bots.forEach(b => b.step(M)); if (M.S.phase === 'final') return { out, secs: t / 60 }; }
  return { stuck: M.S.phase };
}
if (main && process.argv[1]?.endsWith('/bot.mjs')) {
  const set = { RULES: {}, bot: {}, TUNE: {} }; for (const a of process.argv.slice(3)) { const [k, v] = a.split('='); if (k === 'kind') set.kind = 1; else if (k === 'n') set.n = +v; else if (k === 'pace') set.bot.pace = v.split(',').map(Number); else (k in RULES ? set.RULES : k in TUNE ? set.TUNE : set.bot)[k] = +v; }
  for (const kind of [1, 0]) {
    const R = await spread(import.meta.url, 'duel', +(process.argv[2] || 16), { ...set, kind }), bad = R.filter(r => r.stuck); if (bad.length) { console.log('stuck', bad); process.exit(1); }
    const L = R.flatMap(r => r.out), mean = k => (L.reduce((s, q) => s + q[k], 0) / L.length).toFixed(1), at = p => L.map(q => q.h).sort((a, b) => a - b)[Math.floor(p * (L.length - 1))];
    console.log(`${kind ? 'left alone' : 'wrecked   '}: ${L.length} goes, ${at(0.1)} / ${at(0.5)} / ${at(0.9)} m (low, middle, high), peak ${mean('peak')} m, ${mean('drops')} things dropped, ${mean('fell')} fell, ${mean('strikes')} strikes, ${(R.reduce((s, r) => s + r.secs, 0) / R.length / 60).toFixed(1)} minutes a match`);
  }
}
