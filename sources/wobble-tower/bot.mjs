// The computer rival plays itself, to see that a match against it never sticks and that rounds end about where they should.
// node bot.mjs [matches]
import { main, spread } from './par.mjs';
import { Match } from '../../apps/wobble-tower/rules.js';
import { Bot } from '../../apps/wobble-tower/bot.js';
import { rng } from './robot.mjs';
export function duel(seed) {
  const M = new Match({ players: [{ name: 'A' }, { name: 'B' }], mode: 'live' }, rng(seed)), bots = [new Bot(0, {}, rng(seed + 1)), new Bot(1, {}, rng(seed + 2))], out = []; let strikes = 0;
  for (let t = 0; t < 200000; t++) { M.step(); for (const e of M.events.splice(0)) { if (e.k === 'strike') strikes++; if (e.k === 'crash' || e.k === 'van') out.push({ how: e.k, n: e.items, by: e.by >= 0 }); } bots.forEach(b => b.step(M)); if (M.S.phase === 'scores') M.input(0, { k: 'next' }); if (M.S.phase === 'final') return { out, strikes, secs: t / 60 }; }
  return { stuck: M.S.phase };
}
if (main && process.argv[1]?.endsWith('/bot.mjs')) {
  const R = await spread(import.meta.url, 'duel', +(process.argv[2] || 24)), bad = R.filter(r => r.stuck); if (bad.length) { console.log('stuck', bad); process.exit(1); } const L = R.flatMap(r => r.out), mid = a => a.sort((x, y) => x - y)[a.length >> 1];
  console.log(`ok: ${L.length} rounds, van ${Math.round(100 * L.filter(q => q.how === 'van').length / L.length)}%, typical collapse with ${mid(L.filter(q => q.how === 'crash').map(q => q.n))} things up, blamed on sabotage ${Math.round(100 * L.filter(q => q.by).length / L.filter(q => q.how === 'crash').length)}%, ${(R.reduce((s, r) => s + r.strikes, 0) / L.length).toFixed(1)} strikes and ${(R.reduce((s, r) => s + r.secs, 0) / L.length / 60).toFixed(1)} minutes a round`);
}
