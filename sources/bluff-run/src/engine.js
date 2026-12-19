// Bluff Run rules engine. Pure JavaScript with no DOM or Three.js, so it can be tested
// in Node and later run identically on every phone in multiplayer (seeded RNG).

/* ------------------------------------------------------------------ RNG */

export function rng(seed = Date.now()) {
  let a = seed >>> 0;
  const R = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  R.int = n => Math.floor(R() * n);
  R.pick = arr => arr[Math.floor(R() * arr.length)];
  R.shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return R;
}

/* ------------------------------------------------------------------ Content */

export const DIE_TYPES = {
  standard: { name: 'Standard', price: 0, desc: 'A normal six-sided die.' },
  loaded:   { name: 'Loaded',   price: 4, desc: 'Pick a face. It rolls that face twice as often.' },
  glass:    { name: 'Glass',    price: 6, desc: 'Counts as two of its face. Shatters if you lose a challenge while it matches the bid.' },
  lead:     { name: 'Lead',     price: 5, desc: 'Always shows 1, so it’s always wild.' },
  echo:     { name: 'Echo',     price: 5, desc: 'Copies the face you have most of.' },
  split:    { name: 'Split',    price: 6, desc: 'Shows two faces and counts as both.' }
};

export const CHARMS = {
  cardSharp:   { name: 'Card Sharp',    price: 6, icon: '🃏', desc: 'See one random opponent die each round.' },
  doubleDown:  { name: 'Double Down',   price: 5, icon: '⏫', desc: 'You may raise twice in a row, once per round.' },
  pokerFace:   { name: 'Poker Face',    price: 5, icon: '😐', desc: '+3 chips for each bluff of yours that survives a round.' },
  thickSkin:   { name: 'Thick Skin',    price: 7, icon: '🛡️', desc: 'Your first lost challenge at each table costs no die.' },
  spotSniper:  { name: 'Spot Sniper',   price: 5, icon: '🎯', desc: 'Spot on calls pay triple chips.' },
  hoarder:     { name: 'Hoarder',       price: 4, icon: '🐷', desc: '+1 chip for every 5 you hold when you win a table, up to +5.' },
  fidget:      { name: 'Fidget',        price: 5, icon: '🔄', desc: 'Reroll one of your dice once per round, before you bid.' },
  counter:     { name: 'Counter',       price: 4, icon: '🧮', desc: 'Shows the odds that the current bid is true.' },
  taxCollector:{ name: 'Tax Collector', price: 6, icon: '💰', desc: '+1 chip every time an opponent loses a die.' },
  lastStand:   { name: 'Last Stand',    price: 6, icon: '🔥', desc: 'With one die left, it counts twice.' }
};

export const TRICKS = {
  peek:   { name: 'Peek',        price: 3, icon: '👁️', desc: 'See all of one player’s dice this round.' },
  shake:  { name: 'Shake Again', price: 3, icon: '🎲', desc: 'Reroll all your dice, before you bid.' },
  swap:   { name: 'Swap',        price: 3, icon: '🔀', desc: 'Trade one of your dice blind with the next player.' },
  freeze: { name: 'Freeze',      price: 3, icon: '🧊', desc: 'Use with a bid: the next player must call Liar or raise the count by 2.' }
};

export const BOSSES = {
  dealer: { name: 'The Dealer',    curse: 'noWilds',   desc: 'No wild 1s at this table.' },
  double: { name: 'Madame Double', curse: 'raiseTwo',  desc: 'Every raise must add at least 2 to the count.' },
  shade:  { name: 'The Shade',     curse: 'hideSixes', desc: 'Your own 6s are hidden from you.' }
};

export const PERSONALITIES = {
  cautious:     { name: 'Cautious',     callBelow: 0.48, bluff: 0.05, spot: 0.10 },
  bluffer:      { name: 'Bluffer',      callBelow: 0.30, bluff: 0.40, spot: 0.05 },
  statistician: { name: 'Statistician', callBelow: 0.42, bluff: 0.10, spot: 0.25 },
  copycat:      { name: 'Copycat',      callBelow: 0.40, bluff: 0.15, spot: 0.10 },
  boss:         { name: 'Boss',         callBelow: 0.44, bluff: 0.18, spot: 0.30 },
  // Table 1 regulars: careful callers who open low and rarely bluff, so new players can find their feet.
  rookie:       { name: 'Rookie',       callBelow: 0.57, bluff: 0.03, spot: 0 }
};

const NAMES = [['Moss', 'cautious'], ['Vex', 'bluffer'], ['Abacus', 'statistician'], ['Parrot', 'copycat'],
  ['Juniper', 'statistician'], ['Bramble', 'bluffer'], ['Nettle', 'cautious'], ['Tansy', 'copycat']];

// The run: 3 acts of 3 tables, each act ending at a boss table. `opps` = dice per opponent.
// Table 1 is played against rookies with no Spot on, so new players can learn the basics.
export const RUN = [
  { act: 1, opps: [3, 3], rookie: true },
  { act: 1, opps: [4, 3] },
  { act: 1, opps: [4, 4], boss: 'dealer' },
  { act: 2, opps: [4, 4, 3] },
  { act: 2, opps: [4, 4, 4] },
  { act: 2, opps: [5, 4, 4], boss: 'double' },
  { act: 3, opps: [5, 4, 4] },
  { act: 3, opps: [5, 5, 4] },
  { act: 3, opps: [5, 5, 5], boss: 'shade' }
];

export const START_DICE = 5;
export const START_CHIPS = 4;
export const HEARTS = 3;

/* ------------------------------------------------------------------ Dice */

let dieId = 0;
export function makeDie(type = 'standard', extra = {}) { return { id: ++dieId, type, ...extra }; }

export function rollDie(d, R) {
  if (d.type === 'lead') { d.face = 1; return d; }
  if (d.type === 'loaded') {
    const r = R() * 7;
    if (r < 2) d.face = d.loadedFace;
    else { const others = [1, 2, 3, 4, 5, 6].filter(f => f !== d.loadedFace); d.face = others[Math.floor((r - 2))] ?? others[4]; }
    return d;
  }
  d.face = 1 + R.int(6);
  if (d.type === 'split') { let b; do { b = 1 + R.int(6); } while (b === d.face); d.face2 = b; }
  return d;
}

/** Faces a die counts as, given the rest of its owner's dice. */
export function effFaces(d, own) {
  if (d.type === 'lead') return [1];
  if (d.type === 'split') return [d.face, d.face2];
  if (d.type === 'echo') {
    const tally = {};
    for (const o of own) if (o !== d && o.type !== 'echo') for (const f of effFaces(o, own)) tally[f] = (tally[f] || 0) + 1;
    const best = Object.entries(tally).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
    return [best ? +best[0] : d.face];
  }
  return [d.face];
}

/** How many of `face` one die adds to the count. */
export function dieCount(d, own, face, wild) {
  const fs = effFaces(d, own);
  const hit = fs.includes(face) || (wild && face !== 1 && fs.includes(1));
  return hit ? (d.type === 'glass' ? 2 : 1) : 0;
}

export function playerCount(p, face, wild) {
  let n = 0;
  for (const d of p.dice) n += dieCount(d, p.dice, face, wild);
  if (p.charms?.includes('lastStand') && p.dice.length === 1) n *= 2;
  return n;
}

/* ------------------------------------------------------------------ Odds */

function choose(n, k) { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }
export function pAtLeast(n, k, p) {
  if (k <= 0) return 1; if (k > n) return 0;
  let s = 0; for (let i = k; i <= n; i++) s += choose(n, i) * p ** i * (1 - p) ** (n - i);
  return Math.min(1, s);
}
export function pExactly(n, k, p) { if (k < 0 || k > n) return 0; return choose(n, k) * p ** k * (1 - p) ** (n - k); }

/* ------------------------------------------------------------------ Table */

export class Table {
  /**
   * players: [{ id, name, human, personality, dice: [die], charms: [] }]
   * rules: { wild, raiseTwo, hideSixes, noSpot }
   * script: optional fixed rounds for the tutorial: [{ faces: { [playerId]: [faces] }, starter: playerId }]
   */
  constructor({ players, rules, R, starter = 0, script = null }) {
    this.players = players.map(p => ({ ...p, lost: [], out: false, charms: p.charms || [] }));
    this.rules = { wild: true, raiseTwo: false, hideSixes: false, noSpot: false, ...rules };
    this.script = script;
    this.R = R;
    this.starter = starter;
    this.round = 0;
    this.log = [];
    this.thickSkinUsed = false;
    this.over = false;
  }

  get human() { return this.players.find(p => p.human); }
  alive() { return this.players.filter(p => !p.out); }
  totalDice() { return this.alive().reduce((n, p) => n + p.dice.length, 0); }
  faces() { return this.rules.wild ? [2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6]; }
  nextAlive(i) { const n = this.players.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!this.players[j].out) return j; } return i; }

  startRound() {
    this.round++;
    for (const p of this.alive()) p.dice.forEach(d => rollDie(d, this.R));
    const sc = this.script?.[this.round - 1];
    if (sc) {
      for (const p of this.alive()) { const fs = sc.faces?.[p.id]; if (fs) p.dice.forEach((d, i) => { if (fs[i] != null && d.type === 'standard') d.face = fs[i]; }); }
      const si = this.players.findIndex(p => p.id === sc.starter);
      if (si >= 0) this.starter = si;
    }
    if (this.players[this.starter].out) this.starter = this.nextAlive(this.starter);
    this.turn = this.starter;
    this.bid = null;
    this.bids = [];
    this.phase = 'bidding';
    this.frozen = false;
    this.doubleArmed = false;
    this.rf = { fidget: false, doubleDown: false, bidYet: false, trickUsed: false };
    this.known = new Map(); // die id -> face info the human can see on other players' dice
    const h = this.human;
    if (h && !h.out && h.charms.includes('cardSharp')) {
      const pool = this.alive().filter(p => p !== h).flatMap(p => p.dice);
      if (pool.length) { const d = this.R.pick(pool); this.known.set(d.id, true); }
    }
    return this;
  }

  /** Is `next` a legal bid now? Returns an error message, or '' when legal. */
  checkBid(count, face) {
    if (!this.faces().includes(face)) return 'You can’t bid on that face here.';
    if (!Number.isInteger(count) || count < 1) return 'Bid at least one.';
    const b = this.bid;
    if (!b) return '';
    const min2 = this.rules.raiseTwo || this.frozen;
    if (min2) return count >= b.count + 2 ? '' : `Raise the count by at least 2 (to ${b.count + 2}).`;
    if (count > b.count || (count === b.count && face > b.face)) return '';
    return 'Raise the count, or keep it and pick a higher face.';
  }

  minBid() {
    const b = this.bid, fs = this.faces();
    if (!b) return { count: 1, face: fs[0] };
    if (this.rules.raiseTwo || this.frozen) return { count: b.count + 2, face: b.face };
    const higher = fs.find(f => f > b.face);
    return higher ? { count: b.count, face: higher } : { count: b.count + 1, face: fs[0] };
  }

  doBid(pid, count, face, { freeze = false } = {}) {
    if (this.phase !== 'bidding' || this.players[this.turn].id !== pid) throw new Error('Not your turn');
    const err = this.checkBid(count, face); if (err) throw new Error(err);
    const p = this.players[this.turn];
    this.bid = { count, face, by: pid };
    this.bids.push({ ...this.bid, total: this.trueTotal(face) });
    this.frozen = !!freeze;
    if (p.human) this.rf.bidYet = true;
    // Double Down: the human may raise again straight away, once per round.
    if (p.human && p.charms.includes('doubleDown') && !this.rf.doubleDown && !freeze) {
      this.doubleArmed = true; this.rf.doubleDown = true;
      return { type: 'bid', pid, count, face, again: true };
    }
    this.doubleArmed = false;
    this.turn = this.nextAlive(this.turn);
    return { type: 'bid', pid, count, face };
  }
  passDouble() { if (!this.doubleArmed) return; this.doubleArmed = false; this.turn = this.nextAlive(this.turn); }

  trueTotal(face) { return this.alive().reduce((n, p) => n + playerCount(p, face, this.rules.wild), 0); }

  /** Liar or Spot on. Resolves the round and returns everything the UI needs to show it. */
  challenge(pid, kind) {
    if (this.phase !== 'bidding' || !this.bid) throw new Error('Nothing to challenge');
    if (kind === 'spot' && this.rules.noSpot) throw new Error('No spot on at this table');
    if (this.players[this.turn].id !== pid) throw new Error('Not your turn');
    if (this.doubleArmed) this.doubleArmed = false;
    const caller = this.players[this.turn];
    const bidder = this.players.find(p => p.id === this.bid.by);
    const { count, face } = this.bid;
    const total = this.trueTotal(face);
    const perPlayer = this.alive().map(p => ({ id: p.id, n: playerCount(p, face, this.rules.wild) }));
    const res = { kind, caller: caller.id, bidder: bidder.id, bid: { count, face }, total, perPlayer, chips: 0, notes: [], losers: [], gainer: null, shattered: [] };
    const h = this.human;
    if (kind === 'liar') {
      const loser = total >= count ? caller : bidder;
      res.correct = total < count;
      this._lose(loser, res);
      if (h && caller === h && res.correct) { res.chips += 1; res.notes.push('+1 chip for a correct call'); }
    } else {
      res.correct = total === count;
      if (res.correct) {
        this._gain(caller, res);
        if (h && caller === h) {
          const pay = h.charms.includes('spotSniper') ? 6 : 2;
          res.chips += pay; res.notes.push(`+${pay} chips for spot on`);
        }
      } else this._lose(caller, res);
    }
    // Poker Face: bluffs that weren't caught this round.
    if (h && h.charms.includes('pokerFace') && !res.losers.includes(h.id)) {
      const bluffs = this.bids.filter(b => b.by === h.id && b.total < b.count && !(b === this.bids.at(-1) && kind === 'liar')).length;
      if (bluffs) { res.chips += 3 * bluffs; res.notes.push(`+${3 * bluffs} chips: Poker Face`); }
    }
    this.phase = 'reveal';
    const loserP = this.players.find(p => p.id === res.losers[0]);
    this.starter = loserP ? this.players.indexOf(loserP) : this.players.indexOf(caller);
    if (loserP?.out) this.starter = this.nextAlive(this.starter);
    const humanOut = h && h.out;
    if (this.alive().length <= 1 || humanOut) { this.over = true; res.over = true; res.won = !humanOut && h ? true : this.alive()[0]?.id; }
    this.log.push(res);
    return res;
  }

  _lose(p, res) {
    const h = this.human;
    if (p === h && h.charms.includes('thickSkin') && !this.thickSkinUsed) {
      this.thickSkinUsed = true; res.saved = p.id; res.notes.push('Thick Skin saved your die'); return;
    }
    const face = this.bid.face;
    let i = p.dice.findIndex(d => d.type === 'glass' && dieCount(d, p.dice, face, this.rules.wild) > 0);
    if (i >= 0) res.shattered.push({ pid: p.id, die: p.dice[i] });
    else {
      i = p.dice.findIndex(d => d.type === 'standard');
      if (i < 0) i = p.dice.length - 1;
    }
    const [d] = p.dice.splice(i, 1);
    if (!res.shattered.some(s => s.die === d)) p.lost.push(d);
    res.losers.push(p.id);
    if (!p.dice.length) { p.out = true; res.eliminated = p.id; }
    if (h && p !== h && h.charms.includes('taxCollector')) { res.chips += 1; res.notes.push('+1 chip: Tax Collector'); }
  }
  _gain(p, res) {
    if (p.lost.length) { p.dice.push(p.lost.pop()); res.gainer = p.id; }
  }

  /* --- human abilities --- */

  canPreBid() { return this.phase === 'bidding' && this.players[this.turn]?.human && !this.rf.bidYet; }

  fidget(dieIdx) {
    const h = this.human;
    if (!h.charms.includes('fidget') || this.rf.fidget || !this.canPreBid()) throw new Error('Can’t fidget now');
    this.rf.fidget = true; rollDie(h.dice[dieIdx], this.R);
  }
  trickPeek(pid) { const p = this.players.find(q => q.id === pid); for (const d of p.dice) this.known.set(d.id, true); }
  trickShake() { if (!this.canPreBid()) throw new Error('Use it before you bid'); this.human.dice.forEach(d => rollDie(d, this.R)); }
  trickSwap(dieIdx) {
    const h = this.human, n = this.players[this.nextAlive(this.players.indexOf(h))];
    const j = this.R.int(n.dice.length);
    const mine = h.dice[dieIdx], theirs = n.dice[j];
    h.dice[dieIdx] = theirs; n.dice[j] = mine;
    return { from: n.id, got: theirs };
  }

  /** Odds the current bid is true, from the human's point of view. */
  humanOdds() {
    const h = this.human; if (!this.bid || !h) return null;
    const { count, face } = this.bid, wild = this.rules.wild;
    let mine = 0; const hidden = [];
    for (const d of h.dice) {
      if (this.rules.hideSixes && d.face === 6 && d.type !== 'split') { hidden.push(d); continue; }
      mine += dieCount(d, h.dice, face, wild);
    }
    if (h.charms.includes('lastStand') && h.dice.length === 1) mine *= 2;
    for (const p of this.alive()) if (p !== h) for (const d of p.dice) {
      if (this.known.has(d.id)) mine += dieCount(d, p.dice, face, wild); else hidden.push(d);
    }
    const need = count - mine;
    if (need <= 0) return 1;
    return countDist(hidden, face, wild).slice(need).reduce((a, b) => a + b, 0);
  }
}

/* ------------------------------------------------------------------ AI */

/** Chance one hidden die adds 0, 1 or 2 to the count. Everyone can see what types of dice a player has. */
function dieDist(d, f, wild) {
  const p1 = wild && f !== 1 ? 1 / 3 : 1 / 6;
  if (d.type === 'lead') return (wild || f === 1) ? [0, 1, 0] : [1, 0, 0];
  if (d.type === 'glass') return [1 - p1, 0, p1];
  if (d.type === 'split') { const p = wild && f !== 1 ? 0.6 : 1 / 3; return [1 - p, p, 0]; }
  return [1 - p1, p1, 0];
}
/** Distribution of the total count across hidden dice: dist[k] = P(total = k). */
export function countDist(dice, f, wild) {
  let dist = [1];
  for (const d of dice) {
    const dd = dieDist(d, f, wild), next = new Array(dist.length + 2).fill(0);
    dist.forEach((p, k) => dd.forEach((q, j) => { next[k + j] += p * q; }));
    dist = next;
  }
  return dist;
}

/**
 * What one player can work out about a face: how many they can see (their own dice, plus any
 * they peeked at), how many dice are hidden from them, and the expected total on the table.
 * Your own 6s at the Shade's table count as hidden.
 */
export function expectedCount(t, face, viewerId) {
  const me = t.players.find(p => p.id === viewerId), wild = t.rules.wild;
  let mine = 0, seen = 0; const hidden = [];
  if (me && !me.out) {
    for (const d of me.dice) {
      if (t.rules.hideSixes && me.human && d.face === 6 && d.type !== 'split') { hidden.push(d); continue; }
      mine += dieCount(d, me.dice, face, wild);
    }
    if (me.charms?.includes('lastStand') && me.dice.length === 1) mine *= 2;
  }
  for (const p of t.alive()) if (p !== me) for (const d of p.dice) {
    if (t.known?.has(d.id)) seen += dieCount(d, p.dice, face, wild); else hidden.push(d);
  }
  const mean = hidden.reduce((n, d) => n + dieDist(d, face, wild).reduce((a, q, k) => a + q * k, 0), 0);
  return { mine, seen, hidden: hidden.length, expected: mine + seen + mean };
}

export function aiDecide(t, R = t.R) {
  const me = t.players[t.turn];
  const P = PERSONALITIES[me.personality] || PERSONALITIES.statistician;
  const wild = t.rules.wild;
  const hidden = t.alive().filter(p => p !== me).flatMap(p => p.dice);
  const unknown = hidden.length;
  const pf = f => (wild && f !== 1 ? 1 / 3 : 1 / 6);
  const own = f => playerCount(me, f, wild);
  const dists = {};
  const dist = f => dists[f] || (dists[f] = countDist(hidden, f, wild));
  const pTrue = (c, f) => { const need = c - own(f); if (need <= 0) return 1; return dist(f).slice(need).reduce((a, b) => a + b, 0); };
  const pExact = (c, f) => dist(f)[c - own(f)] || 0;
  const b = t.bid;

  if (b) {
    const pt = pTrue(b.count, b.face);
    const spotOk = !t.rules.noSpot;
    if (pt < P.callBelow) {
      if (spotOk && pExact(b.count, b.face) > 0.3 && R() < P.spot) return { action: 'spot' };
      return { action: 'liar' };
    }
    if (spotOk && pExact(b.count, b.face) > 0.36 && R() < P.spot * 0.5) return { action: 'spot' };
  }

  // Candidate raises.
  const min = t.minBid();
  const cands = [];
  for (let c = min.count; c <= min.count + 3; c++) for (const f of t.faces()) {
    if (t.checkBid(c, f) === '') cands.push({ c, f, p: pTrue(c, f), mine: own(f) });
  }
  if (!cands.length) return { action: 'liar' };

  if (R() < P.bluff) {
    const lies = cands.filter(x => x.mine === 0).sort((a, b) => a.c - b.c);
    if (lies.length) { const x = lies[0]; return { action: 'bid', count: x.c, face: x.f }; }
  }
  if (me.personality === 'copycat' && b) {
    const same = cands.filter(x => x.f === b.face).sort((a, c) => a.c - c.c)[0];
    if (same && same.p >= 0.45) return { action: 'bid', count: same.c, face: same.f };
  }
  // Prefer the most likely bid, then the smallest raise.
  cands.sort((a, c) => (c.p - a.p) || (a.c - c.c) || (c.mine - a.mine));
  const best = cands[0];
  if (b && best.p < P.callBelow * 0.9) return { action: 'liar' };
  // Opening bids: anchor near what's expected, plus a little nerve.
  if (!b) {
    const f = [...t.faces()].sort((x, y) => own(y) - own(x) || y - x)[0];
    const ex = dist(f).reduce((a, p, k) => a + p * k, 0);
    const expect = own(f) + Math.floor(ex * 0.7);
    return { action: 'bid', count: Math.max(1, expect), face: f };
  }
  return { action: 'bid', count: best.c, face: best.f };
}

/* ------------------------------------------------------------------ Run */

export class Run {
  constructor(seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0) {
    this.seed = seed;
    this.R = rng(seed);
    this.index = 0;
    this.hearts = HEARTS;
    this.chips = START_CHIPS;
    this.bag = Array.from({ length: START_DICE }, () => makeDie());
    this.charms = [];
    this.tricks = [];
    this.stats = { tablesWon: 0, challengesWon: 0, bluffs: 0, chipsEarned: 0 };
    this.shop = null;
    this.status = 'map'; // map | table | shop | won | lost
  }

  get spec() { return RUN[this.index]; }
  get boss() { return this.spec.boss ? BOSSES[this.spec.boss] : null; }

  newTable() {
    const s = this.spec, R = this.R;
    const pool = R.shuffle(NAMES);
    const opps = s.opps.map((n, i) => {
      const [name, personality] = pool[i];
      return { id: 'ai' + i, name, personality, dice: Array.from({ length: n }, () => makeDie()) };
    });
    if (s.rookie) for (const o of opps) o.personality = 'rookie';
    if (s.boss) { opps[0].name = BOSSES[s.boss].name; opps[0].personality = 'boss'; opps[0].boss = s.boss; }
    const human = { id: 'you', name: 'You', human: true, dice: this.bag.map(d => ({ ...d })), charms: [...this.charms] };
    const rules = { wild: s.boss !== 'dealer', raiseTwo: s.boss === 'double', hideSixes: s.boss === 'shade', noSpot: !!s.rookie };
    this.status = 'table';
    this.table = new Table({ players: [human, ...opps], rules, R, starter: R.int(opps.length + 1) });
    return this.table;
  }

  /** Apply a resolved round's money and shattered glass to the run. */
  applyRound(res) {
    if (res.chips) { this.chips += res.chips; this.stats.chipsEarned += res.chips; }
    if (res.caller === 'you' && res.correct) this.stats.challengesWon++;
    for (const s of res.shattered) if (s.pid === 'you') {
      const i = this.bag.findIndex(d => d.id === s.die.id);
      if (i >= 0) this.bag[i] = makeDie();
    }
  }

  /** Finish the current table. Returns the payout breakdown when won. */
  finishTable(won) {
    if (won) {
      const h = this.table.human;
      const lines = [['Table won', 5], ['Dice left', h.dice.length]];
      if (this.charms.includes('hoarder')) lines.push(['Hoarder', Math.min(5, Math.floor(this.chips / 5))]);
      const total = lines.reduce((n, l) => n + l[1], 0);
      this.chips += total; this.stats.chipsEarned += total; this.stats.tablesWon++;
      this.index++;
      if (this.index >= RUN.length) { this.status = 'won'; return { lines, total, runWon: true }; }
      this.openShop();
      return { lines, total };
    }
    this.hearts--;
    this.status = this.hearts <= 0 ? 'lost' : 'map';
    return { lost: true, hearts: this.hearts };
  }

  /* --- shop --- */

  openShop() {
    this.status = 'shop';
    this.shop = { rerolls: 0, offers: [], tricks: [] };
    this.rollShop();
  }
  rollShop() {
    const R = this.R;
    const charmPool = Object.keys(CHARMS).filter(k => !this.charms.includes(k));
    const diePool = Object.keys(DIE_TYPES).filter(k => k !== 'standard');
    const offers = [];
    const used = new Set();
    while (offers.length < 3) {
      const isDie = R() < 0.45 || !charmPool.length;
      const key = isDie ? R.pick(diePool) : R.pick(charmPool);
      if (used.has(key)) continue; used.add(key);
      offers.push(isDie ? { kind: 'die', key, price: DIE_TYPES[key].price } : { kind: 'charm', key, price: CHARMS[key].price });
    }
    this.shop.offers = offers;
    this.shop.tricks = R.shuffle(Object.keys(TRICKS)).slice(0, 2).map(key => ({ kind: 'trick', key, price: TRICKS[key].price }));
  }
  rerollCost() { return 2 + this.shop.rerolls; }
  reroll() {
    const c = this.rerollCost(); if (this.chips < c) throw new Error('Not enough chips');
    this.chips -= c; this.shop.rerolls++; this.rollShop();
  }
  /** Buy an offer. For dice pass the bag slot to replace (and loadedFace for Loaded). */
  buy(offer, { slot, loadedFace } = {}) {
    if (offer.sold) throw new Error('Sold out');
    if (this.chips < offer.price) throw new Error('Not enough chips');
    if (offer.kind === 'charm') { if (this.charms.length >= 5) throw new Error('Charm slots full: sell one first'); this.charms.push(offer.key); }
    else if (offer.kind === 'trick') { if (this.tricks.length >= 2) throw new Error('You can hold 2 tricks'); this.tricks.push(offer.key); }
    else {
      if (slot == null) throw new Error('Pick a die to replace');
      this.bag[slot] = makeDie(offer.key, offer.key === 'loaded' ? { loadedFace: loadedFace || 6 } : {});
    }
    this.chips -= offer.price; offer.sold = true;
  }
  sellCharm(i) { const k = this.charms[i]; if (!k) return; this.chips += Math.floor(CHARMS[k].price / 2); this.charms.splice(i, 1); }
  leaveShop() { this.status = 'map'; this.shop = null; }
  useTrick(key) { const i = this.tricks.indexOf(key); if (i < 0) throw new Error('No such trick'); this.tricks.splice(i, 1); }

  /* --- save --- */

  toJSON() {
    const { seed, index, hearts, chips, bag, charms, tricks, stats, status, shop } = this;
    return { v: 1, seed, index, hearts, chips, bag, charms, tricks, stats, status: status === 'table' ? 'map' : status, shop, rState: this.R() };
  }
  static fromJSON(o) {
    const r = new Run(o.seed);
    Object.assign(r, { index: o.index, hearts: o.hearts, chips: o.chips, bag: o.bag, charms: o.charms, tricks: o.tricks, stats: o.stats, status: o.status, shop: o.shop });
    r.R = rng((o.rState * 4294967296) >>> 0);
    for (const d of r.bag) dieId = Math.max(dieId, d.id);
    return r;
  }
}

export function faceWord(f, n) {
  const w = ['', 'one', 'two', 'three', 'four', 'five', 'six'][f];
  const plural = { one: 'ones', two: 'twos', three: 'threes', four: 'fours', five: 'fives', six: 'sixes' }[w];
  return n === 1 ? w : plural;
}
export function bidText(count, face) { return `${count} × ${face}${count === 1 ? '' : 's'}`; }
