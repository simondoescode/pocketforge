// Rules tests. Run: node test/engine.test.mjs
import assert from 'node:assert/strict';
import { rng, makeDie, rollDie, dieCount, playerCount, Table, Run, aiDecide, pAtLeast, RUN, expectedCount } from '../src/engine.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', name); };
const die = (type, face, extra = {}) => ({ ...makeDie(type, extra), face, ...extra });
const table = (humanDice, oppDice, rules = {}, charms = []) => {
  const t = new Table({
    players: [{ id: 'you', name: 'You', human: true, dice: humanDice, charms }, { id: 'ai0', name: 'Moss', personality: 'cautious', dice: oppDice }],
    rules, R: rng(1), starter: 0
  });
  t.round = 1; t.turn = 0; t.bid = null; t.bids = []; t.phase = 'bidding'; t.frozen = false; t.rf = { bidYet: false }; t.known = new Map();
  return t;
};

test('wild 1s count for every other face, but not when the Dealer bans them', () => {
  const p = { dice: [die('standard', 1), die('standard', 4), die('standard', 4)] };
  assert.equal(playerCount(p, 4, true), 3);
  assert.equal(playerCount(p, 4, false), 2);
  assert.equal(playerCount(p, 1, false), 1);
});

test('special dice count the way the shop says', () => {
  const own = [die('glass', 5), die('split', 2, { face2: 5 }), die('lead', 1), die('standard', 5), die('echo', 3)];
  assert.equal(dieCount(own[0], own, 5, true), 2, 'glass counts double');
  assert.equal(dieCount(own[1], own, 2, true), 1); assert.equal(dieCount(own[1], own, 5, true), 1, 'split counts as both');
  assert.equal(dieCount(own[2], own, 6, true), 1, 'lead is always wild');
  assert.equal(dieCount(own[2], own, 6, false), 0, 'lead is only a 1 without wilds');
  assert.equal(dieCount(own[4], own, 5, true), 1, 'echo copies the most common face (5)');
  assert.equal(playerCount({ dice: own }, 5, true), 2 + 1 + 1 + 1 + 1);
  assert.equal(playerCount({ dice: [die('standard', 3)], charms: ['lastStand'] }, 3, true), 2, 'last stand doubles a lone die');
});

test('loaded dice roll their face about twice as often', () => {
  const R = rng(42), d = makeDie('loaded', { loadedFace: 6 });
  let six = 0; const N = 70000;
  for (let i = 0; i < N; i++) if (rollDie(d, R).face === 6) six++;
  assert.ok(Math.abs(six / N - 2 / 7) < 0.01, `six rate ${six / N}`);
});

test('bid raises follow the rules, including raise-by-2 and Freeze', () => {
  const t = table([die('standard', 2)], [die('standard', 3)]);
  assert.equal(t.checkBid(1, 1), 'You can’t bid on that face here.');
  t.doBid('you', 2, 4);
  assert.notEqual(t.checkBid(2, 3), '');
  assert.equal(t.checkBid(2, 5), '');
  assert.equal(t.checkBid(3, 2), '');
  const t2 = table([die('standard', 2)], [die('standard', 3)], { raiseTwo: true });
  t2.doBid('you', 2, 4);
  assert.notEqual(t2.checkBid(3, 6), ''); assert.equal(t2.checkBid(4, 2), '');
  const t3 = table([die('standard', 2)], [die('standard', 3)]);
  t3.doBid('you', 2, 4, { freeze: true });
  assert.notEqual(t3.checkBid(3, 4), ''); assert.equal(t3.checkBid(4, 4), '');
});

test('Liar: the wrong side loses a die; correct calls pay a chip', () => {
  const t = table([die('standard', 5), die('standard', 5)], [die('standard', 2), die('standard', 3)]);
  t.turn = 1; t.doBid('ai0', 3, 5);           // only two 5s exist
  const r = t.challenge('you', 'liar');
  assert.equal(r.total, 2); assert.equal(r.correct, true);
  assert.deepEqual(r.losers, ['ai0']); assert.equal(r.chips, 1);
  assert.equal(t.players[1].dice.length, 1);
  assert.equal(t.starter, 1, 'the loser starts the next round');
});

test('Spot on wins a lost die back, and Thick Skin saves the first loss', () => {
  const t = table([die('standard', 5), die('standard', 2)], [die('standard', 5), die('standard', 3)], {}, ['thickSkin', 'spotSniper']);
  t.turn = 1; t.doBid('ai0', 2, 5);
  let r = t.challenge('you', 'liar');            // the bid is true (two 5s), so calling Liar is wrong
  assert.equal(r.total, 2); assert.equal(r.saved, 'you'); assert.equal(t.human.dice.length, 2);
  t.startRound(); t.human.dice.forEach(d => (d.face = 4)); t.players[1].dice.forEach(d => (d.face = 4));
  t.turn = 1; t.bid = null; t.doBid('ai0', 3, 4);
  r = t.challenge('you', 'spot');
  assert.equal(r.total, 4); assert.equal(r.correct, false); assert.deepEqual(r.losers, ['you']);
  t.startRound(); t.human.dice.forEach(d => (d.face = 4)); t.players[1].dice.forEach(d => (d.face = 4));
  t.turn = 1; t.bid = null; t.doBid('ai0', 3, 4);
  r = t.challenge('you', 'spot');
  assert.equal(r.correct, true); assert.equal(r.gainer, 'you'); assert.equal(r.chips, 6, 'spot sniper triples');
  assert.equal(t.human.dice.length, 2);
});

test('glass shatters when it matches a bid you lose on', () => {
  const g = die('glass', 6);
  const t = table([g, die('standard', 2)], [die('standard', 1), die('standard', 3)]);
  t.doBid('you', 5, 6);                              // glass 2 + wild 1 = 3 < 5
  const r = t.challenge('ai0', 'liar');
  assert.equal(r.shattered.length, 1); assert.equal(r.shattered[0].die, g);
  assert.ok(!t.human.dice.includes(g));
});

test('losing your last die ends the table', () => {
  const t = table([die('standard', 2)], [die('standard', 3), die('standard', 3)]);
  t.doBid('you', 2, 2);
  const r = t.challenge('ai0', 'liar');
  assert.equal(r.over, true); assert.equal(t.over, true); assert.equal(r.eliminated, 'you');
});

test('AI always makes a legal move', () => {
  for (let s = 0; s < 300; s++) {
    const R = rng(s);
    const players = [0, 1, 2].map(i => ({ id: 'p' + i, name: 'P' + i, personality: ['cautious', 'bluffer', 'copycat'][i], dice: Array.from({ length: 2 + R.int(4) }, () => makeDie()) }));
    const t = new Table({ players, rules: { wild: s % 2 === 0, raiseTwo: s % 3 === 0 }, R, starter: 0 }).startRound();
    for (let k = 0; k < 40 && t.phase === 'bidding'; k++) {
      const a = aiDecide(t);
      if (a.action === 'bid') t.doBid(t.players[t.turn].id, a.count, a.face);
      else t.challenge(t.players[t.turn].id, a.action === 'spot' ? 'spot' : 'liar');
    }
    assert.equal(t.phase, 'reveal');
  }
});

test('a run pays out, shops, and saves', () => {
  const run = new Run(7);
  run.newTable();
  const pay = run.finishTable(true);
  assert.equal(pay.total, 5 + 5); assert.equal(run.status, 'shop'); assert.equal(run.chips, 14);
  const offer = run.shop.offers.find(o => o.kind === 'charm') || run.shop.offers[0];
  run.buy(offer, { slot: 0, loadedFace: 6 });
  assert.equal(run.chips, 14 - offer.price);
  assert.throws(() => run.buy(offer));
  const copy = Run.fromJSON(JSON.parse(JSON.stringify(run)));
  assert.equal(copy.chips, run.chips); assert.deepEqual(copy.charms, run.charms); assert.equal(copy.index, 1);
  const r2 = new Run(8); r2.newTable();
  assert.deepEqual(r2.finishTable(false), { lost: true, hearts: 2 });
  assert.equal(RUN.length, 9);
});

test('odds helper is sane', () => {
  assert.equal(pAtLeast(10, 0, 1 / 3), 1);
  assert.equal(pAtLeast(3, 4, 1 / 3), 0);
  assert.ok(Math.abs(pAtLeast(1, 1, 1 / 6) - 1 / 6) < 1e-12);
});

test('a scripted round deals the given faces and starter, then rolls freely', () => {
  const t = new Table({
    players: [{ id: 'you', name: 'You', human: true, dice: [makeDie(), makeDie(), makeDie()] }, { id: 'moss', name: 'Moss', personality: 'rookie', dice: [makeDie(), makeDie(), makeDie()] }],
    R: rng(3), starter: 0, script: [{ faces: { you: [5, 5, 1], moss: [5, 3, 2] }, starter: 'moss' }]
  });
  t.startRound();
  assert.deepEqual(t.human.dice.map(d => d.face), [5, 5, 1]);
  assert.deepEqual(t.players[1].dice.map(d => d.face), [5, 3, 2]);
  assert.equal(t.turn, 1, 'Moss starts');
  assert.equal(t.trueTotal(5), 4);
  t.startRound();
  assert.ok(t.human.dice.every(d => d.face >= 1 && d.face <= 6));
});

test('no Spot on at rookie tables, for anyone', () => {
  const t = table([die('standard', 3)], [die('standard', 3)], { noSpot: true });
  t.doBid('you', 1, 3);
  assert.throws(() => t.challenge('ai0', 'spot'));
  for (let i = 0; i < 200; i++) { const a = aiDecide(t, rng(i)); assert.notEqual(a.action, 'spot'); }
  const r = new Run(5); const tt = r.newTable();
  assert.ok(tt.rules.noSpot, 'table 1 has no spot on');
  assert.ok(tt.players.filter(p => !p.human).every(p => p.personality === 'rookie'));
  r.index = 1; assert.ok(!r.newTable().rules.noSpot, 'table 2 does');
});

test('expected count: what you see plus a third of each hidden die', () => {
  const t = table([die('standard', 5), die('standard', 5), die('standard', 1)], [die('standard', 5), die('standard', 3), die('standard', 2)]);
  const e = expectedCount(t, 5, 'you');
  assert.equal(e.mine, 3); assert.equal(e.hidden, 3);
  assert.ok(Math.abs(e.expected - 4) < 1e-9);
  const nw = table([die('standard', 5)], [die('standard', 2), die('standard', 2)], { wild: false });
  assert.ok(Math.abs(expectedCount(nw, 5, 'you').expected - (1 + 2 / 6)) < 1e-9, 'a sixth each without wilds');
  const shade = table([die('standard', 6), die('standard', 6)], [die('standard', 2)], { hideSixes: true });
  assert.equal(expectedCount(shade, 6, 'you').mine, 0, 'hidden sixes are not counted as seen');
  assert.equal(expectedCount(shade, 6, 'you').hidden, 3);
});

console.log(`\n${n} engine tests passed`);
