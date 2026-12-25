// Bluff Run card mode. Inspired by liar's-deck style play: everyone gets 5 cards, a table card
// names the rank of the round, and you play 1–3 cards face down claiming they're that rank.
// Calling LIAR flips only the previous player's cards. Whoever's wrong takes a hot-sauce shot
// from their own tray of six; one of the six is a ghost pepper, and that knocks you out.
import { rng, pickTic, REP_START } from './engine.js';

export const RANKS = ['K', 'Q', 'A'];
export const RANK_NAME = { K: 'Kings', Q: 'Queens', A: 'Aces', J: 'Joker' };
export const HAND = 5, SHOTS = 6, MAX_PLAY = 3;

export function makeDeck() {
  const d = [];
  let id = 0;
  for (const r of RANKS) for (let i = 0; i < 6; i++) d.push({ id: ++id, rank: r });
  d.push({ id: ++id, rank: 'J' }, { id: ++id, rank: 'J' });
  return d;
}

export const isTruth = (card, tableRank) => card.rank === tableRank || card.rank === 'J';

export class CardTable {
  /** players: [{ id, name, personality? }] in turn order. */
  constructor({ players, R = rng(), starter = 0 }) {
    this.R = R;
    this.players = players.map(p => ({ ...p, hand: [], out: false, shots: this.newShots(), shotsTaken: 0 }));
    this.starter = starter;
    this.round = 0;
    this.over = false;
    this.log = [];
    this.reps = Object.fromEntries(players.map(p => [p.id, REP_START])); // who's been caught, and who's been honest
  }
  newShots() { const s = Array(SHOTS).fill('blank'); s[this.R.int(SHOTS)] = 'ghost'; return s; }

  alive() { return this.players.filter(p => !p.out); }
  byId(id) { return this.players.find(p => p.id === id); }
  nextWithCards(i) {
    const n = this.players.length;
    for (let k = 1; k <= n; k++) { const j = (i + k) % n; const p = this.players[j]; if (!p.out && p.hand.length) return j; }
    return -1;
  }
  nextAlive(i) { const n = this.players.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!this.players[j].out) return j; } return i; }

  /** Shuffle, deal 5 each, flip a table card. */
  deal() {
    this.round++;
    const deck = this.R.shuffle(makeDeck());
    for (const p of this.players) p.hand = p.out ? [] : deck.splice(0, HAND);
    this.tableRank = this.R.pick(RANKS);
    if (this.players[this.starter]?.out) this.starter = this.nextAlive(this.starter);
    this.turn = this.starter;
    this.last = null;      // { by, cards } the most recent play, face down
    this.pile = 0;         // cards played this round
    this.phase = 'play';
    return this;
  }

  /** What the current player may do. */
  options() {
    const p = this.players[this.turn];
    const others = this.alive().filter(q => q !== p && q.hand.length);
    const mustCall = !!this.last && !others.length && this.last.by !== p.id;
    return { canPlay: p.hand.length > 0 && !mustCall, canCall: !!this.last && this.last.by !== p.id, mustCall };
  }

  play(pid, cardIds) {
    const p = this.players[this.turn];
    if (this.phase !== 'play' || p.id !== pid) throw new Error('Not your turn');
    if (!this.options().canPlay) throw new Error('You must call Liar');
    if (!cardIds.length || cardIds.length > MAX_PLAY) throw new Error(`Play 1 to ${MAX_PLAY} cards`);
    const cards = cardIds.map(id => p.hand.find(c => c.id === id));
    if (cards.some(c => !c)) throw new Error('You don’t hold that card');
    p.hand = p.hand.filter(c => !cardIds.includes(c.id));
    this.last = { by: pid, cards, lie: cards.some(c => !isTruth(c, this.tableRank)) };
    if (p.tell) this.last.tic = pickTic(p, this.last.lie, this.R, 1);
    this.pile += cards.length;
    const j = this.nextWithCards(this.turn);
    // If nobody else has cards, the next alive player has to call.
    this.turn = j >= 0 ? j : this.nextAlive(this.turn);
    return { type: 'play', by: pid, n: cards.length, left: p.hand.length, tic: this.last.tic };
  }

  /** Call LIAR on the previous play. Returns what happened, including the shot taken. */
  call(pid) {
    const caller = this.players[this.turn];
    if (this.phase !== 'play' || caller.id !== pid) throw new Error('Not your turn');
    if (!this.options().canCall) throw new Error('Nothing to call');
    const accused = this.byId(this.last.by);
    const lie = this.last.cards.some(c => !isTruth(c, this.tableRank));
    const shooter = lie ? accused : caller;
    this.reps[accused.id] = Math.max(0, Math.min(100, this.reps[accused.id] + (lie ? -14 : 9)));
    const res = { type: 'call', caller: caller.id, accused: accused.id, cards: this.last.cards, tableRank: this.tableRank, lie, shooter: shooter.id };
    Object.assign(res, this.shoot(shooter));
    this.phase = 'reveal';
    // The one who took the shot starts the next round if they're still in.
    this.starter = shooter.out ? this.nextAlive(this.players.indexOf(shooter)) : this.players.indexOf(shooter);
    if (this.alive().length <= 1) { this.over = true; res.over = true; res.winner = this.alive()[0]?.id; }
    this.log.push(res);
    return res;
  }

  shoot(p) {
    const shot = p.shots.shift();
    p.shotsTaken++;
    if (shot === 'ghost') { p.out = true; p.hand = []; }
    return { shot, shotsLeft: p.shots.length };
  }
}

/* ------------------------------------------------------------------ AI */

const STYLE = {
  cautious:     { callAt: 0.62, bluff: 0.05, dump: 1 },
  bluffer:      { callAt: 0.72, bluff: 0.45, dump: 2 },
  statistician: { callAt: 0.55, bluff: 0.12, dump: 2 },
  copycat:      { callAt: 0.6,  bluff: 0.2,  dump: 1 },
  boss:         { callAt: 0.52, bluff: 0.25, dump: 2 }
};

function choose(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }

/** Chance the previous play is a lie, from this player's point of view. */
export function lieChance(t, me) {
  const n = t.last.cards.length;
  const mineTrue = me.hand.filter(c => isTruth(c, t.tableRank)).length;
  // 8 truth cards in the deck (6 of the rank + 2 jokers); the 20-card deck minus my hand is unknown.
  const unknown = 20 - me.hand.length - (t.pile - n);
  const truthsLeft = Math.max(0, 8 - mineTrue);
  const allTrue = choose(truthsLeft, n) / Math.max(1, choose(unknown, n));
  // People mostly play true cards when they can; weight the raw odds towards honesty a bit.
  let p = 1 - Math.min(1, allTrue * 2.2);
  const acc = t.byId(t.last.by);
  if (acc.hand.length === 0) p += 0.12;         // emptying your hand is a classic bluff
  if (n === 3) p += 0.1;
  p += (REP_START - (t.reps?.[acc.id] ?? REP_START)) / 50 * 0.16;  // they remember who lies
  return Math.max(0, Math.min(1, p));
}

export function cardAI(t, R = t.R) {
  const me = t.players[t.turn];
  const S = STYLE[me.personality] || STYLE.statistician;
  const opt = t.options();
  if (opt.mustCall) return { action: 'call' };
  if (opt.canCall) {
    const p = lieChance(t, me);
    // Fewer shots left makes you braver about calling; the danger grows each shot.
    const nerve = (SHOTS - me.shots.length) * 0.03;
    if (p > S.callAt - nerve || (!me.hand.length)) return { action: 'call' };
  }
  const truths = me.hand.filter(c => isTruth(c, t.tableRank));
  const lies = me.hand.filter(c => !isTruth(c, t.tableRank));
  let pick;
  if (truths.length && !(lies.length && R() < S.bluff)) {
    // Save jokers for later when possible.
    truths.sort((a, b) => (a.rank === 'J') - (b.rank === 'J'));
    pick = truths.slice(0, Math.min(truths.length, S.dump + (R() < .3 ? 1 : 0), MAX_PLAY));
  } else {
    const n = Math.min(lies.length || truths.length, R() < .6 ? 1 : 2);
    pick = (lies.length ? lies : truths).slice(0, Math.max(1, n));
    if (truths.length && R() < .5) pick = [...pick.slice(0, 1), truths[0]]; // mix one truth in
  }
  return { action: 'play', cards: pick.slice(0, MAX_PLAY).map(c => c.id) };
}
