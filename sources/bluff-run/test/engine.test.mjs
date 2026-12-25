// Rules tests. Run: node test/engine.test.mjs
import assert from 'node:assert/strict';
import { BOSSES, BOSS_POOL, RUN, Run, Table, aiDecide, dieCount, expectedCount, makeDie, pAtLeast, playerCount, rng, rollDie } from '../src/engine.js';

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

/* ---- v9: reading people ---- */

const duel = (you, them, rules = {}, extra = {}) => {
  const t = new Table({ players: [{ id: 'you', name: 'You', human: true, dice: you.map(() => makeDie()), charms: [], ...extra.you }, { id: 'ai0', name: 'Vex', personality: 'bluffer', tell: 'gulp', dice: them.map(() => makeDie()), ...extra.them }], rules, R: rng(5), starter: extra.starter ?? 0 });
  t.startRound();
  you.forEach((f, i) => { t.players[0].dice[i].face = f; }); them.forEach((f, i) => { t.players[1].dice[i].face = f; });
  return t;
};

test('a sworn bid puts two dice at stake, for whoever is wrong', () => {
  let t = duel([2, 2, 3, 3, 4], [5, 5, 6]);
  t.doBid('you', 6, 6, { swear: true });
  let r = t.challenge('ai0', 'liar');
  assert.equal(r.lost.length, 2); assert.equal(t.players[0].dice.length, 3);
  t = duel([6, 6, 6, 1, 4], [5, 5, 6]);
  t.doBid('you', 4, 6, { swear: true });
  r = t.challenge('ai0', 'liar');
  assert.equal(t.players[1].dice.length, 1); assert.ok(r.chips >= 2, 'keeping your word pays');
  t = duel([2, 2, 3, 3, 4], [5, 5, 6], {}, { you: { charms: ['silverTongue'] } });
  t.doBid('you', 6, 6, { swear: true }); t.challenge('ai0', 'liar');
  assert.equal(t.players[0].dice.length, 4, 'Silver Tongue halves it');
});

test('a bluff that survives pays, a caught one costs reputation', () => {
  let t = duel([2, 2, 3], [5, 5, 4]);
  t.doBid('you', 2, 6); t.doBid('ai0', 5, 6);
  let r = t.challenge('you', 'liar');
  assert.equal(r.bluffs, 1); assert.equal(r.chips, 2); // 1 for the call, 1 for the bluff
  t = duel([2, 2, 3], [5, 5, 4]);
  t.doBid('you', 3, 6); r = t.challenge('ai0', 'liar');
  assert.equal(r.bluffs, 0); assert.ok(t.reps.you < 50); assert.ok(r.repDelta < 0);
});

test('tells show up far more on shaky bids than on honest ones', () => {
  const n = { shaky: [0, 0], solid: [0, 0] };
  for (let i = 0; i < 600; i++) for (const [k, them] of [['shaky', [2, 2, 3]], ['solid', [6, 6, 1]]]) {
    const t = duel([4, 4, 4], them, {}, { starter: 1 }); t.R = rng(i * 7 + 1);
    t.doBid('ai0', 3, 6); n[k][0]++; if (t.bid.tic === 'gulp') n[k][1]++;
  }
  assert.ok(n.shaky[1] / n.shaky[0] > 0.5 && n.solid[1] / n.solid[0] < 0.25, JSON.stringify(n));
});

test('stares are limited, need a regular’s bid, and lean the right way', () => {
  let cracks = 0;
  for (let i = 0; i < 300; i++) { const t = duel([4, 4, 4], [2, 2, 3], {}, { starter: 1 }); t.R = rng(i); t.doBid('ai0', 3, 6); if (t.stare().cracked) cracks++; assert.equal(t.canStare(), false, 'once per bid'); }
  assert.ok(cracks > 240);
  const t = duel([4], [2]); assert.equal(t.canStare(), false);
  t.stares = 0; t.doBid('you', 1, 4); assert.throws(() => t.stare());
});

test('a liar gets called on bids an honest player gets away with', () => {
  const calls = rep => { let n = 0; for (let i = 0; i < 300; i++) { const t = duel([2, 2, 3, 4, 4], [5, 3, 2, 4, 4]); t.reps.you = rep; t.doBid('you', 3, 6); if (aiDecide(t, rng(i)).action !== 'bid') n++; } return n; };
  assert.ok(calls(0) > calls(100), `${calls(0)} vs ${calls(100)}`);
});

test('new boss curses', () => {
  let t = duel([2, 3, 4], [2, 3, 4], { changeFace: true });
  t.doBid('you', 1, 4); assert.ok(t.checkBid(2, 4)); assert.equal(t.checkBid(2, 3), ''); assert.equal(t.checkBid(t.minBid().count, t.minBid().face), '');
  t.doBid('ai0', 1, 6); assert.equal(t.checkBid(t.minBid().count, t.minBid().face), '');
  t = duel([2, 3, 4], [2, 3, 4], { doubleLoss: true });
  t.doBid('you', 5, 6); t.challenge('ai0', 'liar'); assert.equal(t.players[0].dice.length, 1);
  t = duel([2, 3, 4], [2, 3, 4], { fog: 2 });
  assert.equal(t.players[0].dice.filter(d => t.isHidden(d)).length, 2);
  t = new Table({ players: [{ id: 'you', human: true, dice: [makeDie()] }, { id: 'a', dice: [makeDie()] }], rules: { fog: 2 }, R: rng(1) }).startRound();
  assert.equal(t.fogged.size, 0, 'your last die is never hidden');
});

test('AI finishes every boss table with legal moves', () => {
  for (const key of Object.keys(BOSSES)) for (let s = 0; s < 40; s++) {
    const run = new Run(s); run.index = [2, 5, 8][Object.values(BOSS_POOL).findIndex(p => p.includes(key))]; run.bosses[run.spec.act] = key; run.rollDoors();
    const t = run.newTable(); t.human.personality = 'bluffer'; let guard = 0;
    while (!t.over) { assert.ok(guard++ < 200); t.startRound(); while (t.phase === 'bidding') { const p = t.players[t.turn], a = aiDecide(t); a.action === 'bid' ? t.doBid(p.id, a.count, a.face, a) : t.challenge(p.id, a.action); } }
  }
});

test('a saved table carries on exactly where it was', () => {
  const play = (run, t, rounds) => { while (!t.over && rounds--) { t.startRound(); while (t.phase === 'bidding') { const p = t.players[t.turn], a = aiDecide(t); a.action === 'bid' ? t.doBid(p.id, a.count, a.face, a) : run.applyRound(t.challenge(p.id, a.action)); } } return t; };
  const a = new Run(42, { stake: 1 }); a.index = 4; a.rollDoors(); const t = a.newTable(1); play(a, t, 2);
  const b = Run.fromJSON(JSON.parse(JSON.stringify(a)));
  assert.equal(b.status, 'table'); assert.deepEqual(b.notes, a.notes); assert.equal(b.rep, a.rep);
  play(a, t, 3); play(b, b.table, 3);
  assert.deepEqual(b.table.players.map(p => p.dice.length), t.players.map(p => p.dice.length)); assert.equal(b.chips, a.chips);
});

test('saves from before v9 still load', () => {
  const r = Run.fromJSON({ v: 1, seed: 9, index: 3, hearts: 2, chips: 12, bag: [makeDie()], charms: ['counter'], tricks: [], stats: { tablesWon: 3, challengesWon: 1, bluffs: 0, chipsEarned: 9 }, status: 'map', shop: null, rState: .4 });
  assert.equal(r.doors.length, 2); assert.equal(r.stats.caught, 0); assert.equal(r.rep, 50); r.newTable();
});

test('the same seed gives everyone the same bosses, tables and shops', () => {
  const a = new Run(77), b = new Run(77); assert.deepEqual([a.bosses, a.doors, a.tells], [b.bosses, b.doors, b.tells]);
  a.table = a.newTable(); a.R; for (let i = 0; i < 9; i++) a.table.R(); a.finishTable(true); b.newTable(); b.finishTable(true);
  assert.deepEqual(a.shop, b.shop); assert.deepEqual(a.doors, b.doors);
});

test('table prizes, the Lucky Sock and stakes', () => {
  const r = new Run(3, { stake: 3 }); assert.equal(r.hearts, 2);
  r.index = 1; r.doors = [{ perk: 'medic', dice: [2, 2], names: ['Moss', 'Vex'] }]; r.newTable(); r.finishTable(true); assert.equal(r.hearts, 3);
  r.charms = ['rabbitFoot']; r.newTable(); assert.ok(r.finishTable(false).sock); assert.equal(r.hearts, 3); assert.equal(r.charms.length, 0);
  r.newTable(); r.finishTable(false); assert.equal(r.hearts, 2);
});

console.log(`\n${n} engine tests passed`);
