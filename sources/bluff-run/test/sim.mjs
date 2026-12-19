// Balance simulation: a sensible bot plays the human seat. Run: node test/sim.mjs
import { rng, Run, aiDecide, RUN, CHARMS } from '../src/engine.js';

function playTable(run, R) {
  const t = run.newTable();
  t.human.personality = 'statistician';
  let guard = 0;
  while (!t.over && guard++ < 500) {
    t.startRound();
    while (t.phase === 'bidding') {
      const p = t.players[t.turn];
      if (t.doubleArmed) { t.passDouble(); continue; }
      const a = aiDecide(t, R);
      if (a.action === 'bid') t.doBid(p.id, a.count, a.face);
      else run.applyRound(t.challenge(p.id, a.action === 'spot' ? 'spot' : 'liar'));
    }
  }
  return !t.human.out;
}

function playRun(seed, { shop = true } = {}) {
  const run = new Run(seed), R = rng(seed + 99);
  const reached = [];
  while (run.status !== 'won' && run.status !== 'lost') {
    const won = playTable(run, R);
    reached.push([run.index, won]);
    run.finishTable(won);
    if (run.status === 'shop') {
      if (shop) {
        // Simple buyer: charms first, then glass/loaded dice into standard slots.
        for (const o of [...run.shop.offers].sort((a, b) => (a.kind === 'charm' ? -1 : 1))) {
          const slot = run.bag.findIndex(d => d.type === 'standard');
          try { if (o.kind === 'charm' || slot >= 0) run.buy(o, { slot, loadedFace: 6 }); } catch {}
        }
      }
      run.leaveShop();
    }
  }
  return { won: run.status === 'won', reached, index: run.index };
}

// Per-table win rates for a plain bot with no upgrades.
const N = 1500;
console.log('Table win rate, plain bot, no charms:');
for (let i = 0; i < RUN.length; i++) {
  let w = 0;
  for (let s = 0; s < N; s++) { const run = new Run(s * 31 + i); run.index = i; if (playTable(run, rng(s))) w++; }
  console.log(`  table ${i + 1}${RUN[i].boss ? ' (boss)' : '       '}  ${(100 * w / N).toFixed(0)}%`);
}
for (const shop of [false, true]) {
  let wins = 0, far = 0; const M = 600;
  for (let s = 0; s < M; s++) { const r = playRun(1000 + s, { shop }); if (r.won) wins++; far += r.index; }
  console.log(`Full runs ${shop ? 'with' : 'without'} shopping: ${(100 * wins / M).toFixed(0)}% won, average tables cleared ${(far / M).toFixed(1)} of 9`);
}
