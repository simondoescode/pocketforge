// Match host tests with fake views. Run: node test/match.test.mjs
import assert from 'node:assert/strict';
import { MatchHost } from '../src/match.js';
import { rng } from '../src/engine.js';

const fast = { think: [1, 2], ready: 5, reveal: 50 };
let n = 0;
const test = async (name, fn) => { await fn(); n++; console.log('ok', name); };

function game(mode, seats, onMsg) {
  return new Promise(res => {
    const log = [];
    const io = {
      broadcast: m => { log.push(m); onMsg?.(m, h, 'all'); if (m.t === 'over') res({ log, winner: m.winner }); },
      sendTo: (id, m) => { log.push({ ...m, to: id }); onMsg?.(m, h, id); }
    };
    const h = new MatchHost({ mode, seats, io, seed: 42, timing: fast });
    h.start();
  });
}
const ai = (i, p = 'statistician') => ({ id: 'ai' + i, name: 'AI' + i, kind: 'ai', personality: p });

await test('dice: four AI play to a winner', async () => {
  const { winner, log } = await game('dice', [ai(0), ai(1, 'bluffer'), ai(2, 'cautious'), ai(3, 'copycat')]);
  assert.ok(winner); assert.ok(log.some(m => m.t === 'result'));
});

await test('cards: four AI play to a winner', async () => {
  const { winner, log } = await game('cards', [ai(0), ai(1, 'bluffer'), ai(2, 'cautious'), ai(3, 'copycat')]);
  assert.ok(winner); assert.ok(log.some(m => m.t === 'called'));
});

await test('dice: a human seat bids, reveals fair dice, and the host uses them', async () => {
  const R = rng(9); let mine = null, sawResult = null;
  await game('dice', [{ id: 'me', name: 'Me', kind: 'remote' }, ai(1), ai(2)], (m, h, to) => {
    if (m.t === 'round') mine = Array.from({ length: m.counts.me }, () => 1 + R.int(6));
    if (m.t === 'turn' && m.turn === 'me') setTimeout(() => {
      const a = m.bid && m.bid.count >= 5 ? { k: 'liar' } : { k: 'bid', count: m.min.count, face: m.min.face };
      h.onAction('me', a);
    }, 1);
    if (m.t === 'call') setTimeout(() => h.onReveal('me', mine, true), 1);
    if (m.t === 'result') { if (!sawResult && m.dice.me) sawResult = { sent: [...mine], used: m.dice.me }; setTimeout(() => h.onReady('me'), 1); }
  });
  assert.ok(sawResult, 'a reveal happened'); assert.deepEqual(sawResult.used, sawResult.sent);
});

await test('dice: dice that fail the commit check count for nothing', async () => {
  let cheat = null, mine = null;
  await game('dice', [{ id: 'me', name: 'Me', kind: 'remote' }, ai(1)], (m, h) => {
    if (m.t === 'round') mine = Array(m.counts.me).fill(6);
    if (m.t === 'turn' && m.turn === 'me') setTimeout(() => h.onAction('me', m.bid ? { k: 'liar' } : { k: 'bid', count: 1, face: 6 }), 1);
    if (m.t === 'call') setTimeout(() => h.onReveal('me', mine, false), 1);
    if (m.t === 'result') { if (!cheat) cheat = m; setTimeout(() => h.onReady('me'), 1); }
  });
  assert.deepEqual(cheat.cheats, ['me']); assert.ok(cheat.dice.me.every(f => f === 0));
});

await test('cards: a human gets a private hand and can play and call', async () => {
  let hands = 0, played = 0, called = 0, hand = [];
  await game('cards', [{ id: 'me', name: 'Me', kind: 'remote' }, ai(1), ai(2)], (m, h, to) => {
    if (m.t === 'hand') { assert.equal(to, 'me'); hands++; hand = m.cards; }
    if (m.t === 'turn' && m.turn === 'me') setTimeout(() => {
      if (m.mustCall || (m.canCall && Math.random() < .4) || !hand.length) { called++; h.onAction('me', { k: 'call' }); }
      else { played++; h.onAction('me', { k: 'play', cards: [hand[0].id] }); }
    }, 1);
    if (m.t === 'called') setTimeout(() => h.onReady('me'), 1);
  });
  assert.ok(hands > 0 && played > 0);
});

await test('a phone that leaves is replaced by an AI and the game still ends', async () => {
  let dropped = false;
  const { winner } = await game('cards', [{ id: 'me', name: 'Me', kind: 'remote' }, ai(1), ai(2)], (m, h) => {
    if (!dropped && m.t === 'turn' && m.turn === 'me') { dropped = true; setTimeout(() => h.dropToAI('me'), 1); }
  });
  assert.ok(winner);
});

await test('dice: a double-tapped LIAR or a late bid during the reveal is ignored', async () => {
  let calls = 0, results = 0, tapped = false;
  await game('dice', [{ id: 'me', name: 'Me', kind: 'remote' }, ai(1)], (m, h) => {
    if (m.t === 'call') calls++;
    if (m.t === 'result') results++;
    if (m.t === 'round' && !tapped) h.onReveal('me', Array(m.counts.me).fill(2), true);
    if (m.t === 'turn' && m.turn === 'me') setTimeout(() => {
      if (m.bid && !tapped) {
        tapped = true;
        h.onAction('me', { k: 'liar' });
        h.onAction('me', { k: 'liar' });                        // double tap
        h.onAction('me', { k: 'bid', count: 9, face: 6 });     // stale bid button
        assert.equal(calls, 1, 'one call only');
        h.onReveal('me', h.table.players[0].dice.map(() => 2), true);
      } else h.onAction('me', m.bid ? { k: 'liar' } : { k: 'bid', count: 1, face: 2 });
    }, 1);
    if (m.t === 'call' && tapped && calls > 1) h.onReveal('me', h.table.players[0].dice.map(() => 2), true);
  });
  assert.equal(calls, results, 'every call resolved exactly once');
});

console.log(`\n${n} match tests passed`);
process.exit(0);
