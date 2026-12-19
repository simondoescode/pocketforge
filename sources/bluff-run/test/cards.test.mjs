// Card mode tests. Run: node test/cards.test.mjs
import assert from 'node:assert/strict';
import { rng } from '../src/engine.js';
import { CardTable, makeDeck, cardAI, isTruth, SHOTS } from '../src/cards.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', name); };
const players = k => Array.from({ length: k }, (_, i) => ({ id: 'p' + i, name: 'P' + i, personality: ['cautious', 'bluffer', 'statistician', 'copycat'][i % 4] }));

test('deck has 6 of each rank and 2 jokers', () => {
  const d = makeDeck();
  assert.equal(d.length, 20);
  for (const r of ['K', 'Q', 'A']) assert.equal(d.filter(c => c.rank === r).length, 6);
  assert.equal(d.filter(c => c.rank === 'J').length, 2);
});

test('deal gives 5 cards each and a table rank; each player has one ghost in six shots', () => {
  const t = new CardTable({ players: players(4), R: rng(3) }).deal();
  for (const p of t.players) { assert.equal(p.hand.length, 5); assert.equal(p.shots.length, SHOTS); assert.equal(p.shots.filter(s => s === 'ghost').length, 1); }
  assert.ok(['K', 'Q', 'A'].includes(t.tableRank));
});

test('calling LIAR flips only the previous play', () => {
  const t = new CardTable({ players: players(3), R: rng(5) }).deal();
  t.tableRank = 'K';
  t.players[0].hand = [{ id: 1, rank: 'K' }, { id: 2, rank: 'Q' }, { id: 3, rank: 'A' }];
  t.players[1].hand = [{ id: 4, rank: 'K' }, { id: 5, rank: 'J' }];
  t.players[0].shots = ['blank', 'blank', 'ghost', 'blank', 'blank', 'blank'];
  t.turn = 0;
  t.play('p0', [1, 2]);                        // K + Q: a lie
  assert.equal(t.turn, 1);
  const r = t.call('p1');
  assert.deepEqual(r.cards.map(c => c.rank), ['K', 'Q']);
  assert.equal(r.lie, true); assert.equal(r.shooter, 'p0'); assert.equal(r.shot, 'blank'); assert.equal(r.shotsLeft, 5);
  assert.equal(t.starter, 0);
});

test('a wrong call costs the caller, and jokers count as true', () => {
  const t = new CardTable({ players: players(2), R: rng(6) }).deal();
  t.tableRank = 'A';
  t.players[0].hand = [{ id: 1, rank: 'A' }, { id: 2, rank: 'J' }, { id: 3, rank: 'Q' }];
  t.players[1].shots = ['ghost', 'blank', 'blank', 'blank', 'blank', 'blank'];
  t.turn = 0;
  t.play('p0', [1, 2]);
  const r = t.call('p1');
  assert.equal(r.lie, false); assert.equal(r.shooter, 'p1'); assert.equal(r.shot, 'ghost');
  assert.equal(t.byId('p1').out, true); assert.equal(r.over, true); assert.equal(r.winner, 'p0');
});

test('you cannot call on the first play, and must call when nobody else has cards', () => {
  const t = new CardTable({ players: players(2), R: rng(7) }).deal();
  t.turn = 0;
  assert.equal(t.options().canCall, false);
  t.players[0].hand = [{ id: 1, rank: 'K' }];
  t.play('p0', [1]);
  assert.equal(t.turn, 1);
  assert.equal(t.options().mustCall, true);
  assert.throws(() => t.play('p1', [t.players[1].hand[0].id]));
});

test('AI games always finish with one winner', () => {
  let rounds = 0;
  for (let s = 0; s < 400; s++) {
    const R = rng(s), t = new CardTable({ players: players(2 + (s % 3)), R });
    let guard = 0;
    while (!t.over && guard++ < 200) {
      t.deal();
      while (t.phase === 'play') {
        const a = cardAI(t, R);
        if (a.action === 'call') t.call(t.players[t.turn].id); else t.play(t.players[t.turn].id, a.cards);
      }
      rounds++;
    }
    assert.ok(t.over); assert.equal(t.alive().length, 1);
  }
  console.log('   average rounds per game:', (rounds / 400).toFixed(1));
});

test('isTruth', () => { assert.ok(isTruth({ rank: 'J' }, 'K')); assert.ok(!isTruth({ rank: 'Q' }, 'K')); });

console.log(`\n${n} card tests passed`);
