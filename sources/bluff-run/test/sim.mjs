// Balance simulation: a sensible bot plays the human seat. Run: node test/sim.mjs
import { rng, Run, aiDecide, expectedCount, RUN } from '../src/engine.js';

// `reads`: also watch for known tells and stare at borderline bids, as an attentive player would.
let reads = false;
function playTable(run, R) {
  const t = run.newTable(R.int(run.doors.length));
  t.human.personality = 'statistician';
  let guard = 0;
  while (!t.over && guard++ < 500) {
    t.startRound();
    while (t.phase === 'bidding') {
      const p = t.players[t.turn];
      if (t.doubleArmed) { t.passDouble(); continue; }
      let a = aiDecide(t, R);
      if (reads && p.human && t.bid) {
        const b = t.bids.at(-1), who = t.players.find(q => q.id === b.by), known = run.notesOn(who.name).find(n => n.tell);
        let lie = 0.62 * (1 - t.humanOdds()), o = lie / (1 - lie);
        if (known) o *= known.tic === b.tic ? 2.4 : 0.55;
        if (t.canStare() && o > 0.35 && o < 1.6) o *= t.stare().cracked ? 3.5 : 0.35;
        lie = o / (1 + o);
        const raises = t.faces().flatMap(f => [0, 1, 2].map(k => ({ count: b.count + k, face: f }))).filter(x => t.checkBid(x.count, x.face) === '')
          .map(x => ({ ...x, safe: 1 - (() => { const e = expectedCount(t, x.face, p.id); return Math.max(0, x.count - e.expected) / 4; })() - (x.count - b.count) * 0.05 })).sort((x, y) => y.safe - x.safe);
        a = lie > 0.47 || !raises.length ? { action: 'liar' } : { action: 'bid', ...raises[0] };
      }
      if (a.action === 'bid') t.doBid(p.id, a.count, a.face, { swear: a.swear });
      else run.applyRound(t.challenge(p.id, a.action === 'spot' ? 'spot' : 'liar'));
    }
  }
  return !t.human.out;
}

function playRun(seed, { shop = true } = {}) {
  const run = new Run(seed), R = rng(seed + 99);
  const reached = [];
  while (run.status !== 'won' && run.status !== 'lost') {
    if (reached.length > 40) throw new Error('run never ends');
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
const N = +(process.env.N || 1500);
for (reads of [false, true]) {
console.log(reads ? 'Table win rate, watching tells and staring:' : 'Table win rate, plain bot, no charms:');
for (let i = 0; i < RUN.length; i++) {
  let w = 0;
  for (let s = 0; s < N; s++) { const run = new Run(s * 31 + i); run.index = i; run.rollDoors(); if (playTable(run, rng(s))) w++; }
  console.log(`  table ${i + 1}${RUN[i].boss ? ' (boss)' : '       '}  ${(100 * w / N).toFixed(0)}%`);
}
}
for (const [shop, r] of [[false, false], [true, false], [true, true]]) {
  reads = r; let wins = 0, far = 0; const M = Math.round(N * 0.4);
  for (let s = 0; s < M; s++) { const r = playRun(1000 + s, { shop }); if (r.won) wins++; far += r.index; }
  console.log(`Full runs ${shop ? 'with' : 'without'} shopping${r ? ' and reading people' : ''}: ${(100 * wins / M).toFixed(0)}% won, average tables cleared ${(far / M).toFixed(1)} of 9`);
}
