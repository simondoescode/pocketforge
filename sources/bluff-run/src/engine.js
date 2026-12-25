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
  R.save = () => a;                       // the generator's position, so a saved table picks up where it left off
  R.load = v => { a = v >>> 0; return R; };
  R.int = n => Math.floor(R() * n);
  R.pick = arr => arr[Math.floor(R() * arr.length)];
  R.shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return R;
}

/** Mix numbers into one seed, so each table and shop of a run gets its own repeatable luck. */
export function mixSeed(...ns) { let h = 2166136261; for (const n of ns) { h = Math.imul(h ^ (n >>> 0), 16777619); h ^= h >>> 13; } return h >>> 0; }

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
  pokerFace:   { name: 'Poker Face',    price: 5, icon: '😐', desc: '+3 more chips for each bluff you get away with.' },
  thickSkin:   { name: 'Thick Skin',    price: 7, icon: '🛡️', desc: 'Your first lost challenge at each table costs no die.' },
  spotSniper:  { name: 'Spot Sniper',   price: 5, icon: '🎯', desc: 'Spot on calls pay triple chips.' },
  hoarder:     { name: 'Hoarder',       price: 4, icon: '🐷', desc: '+1 chip for every 5 you hold when you win a table, up to +5.' },
  fidget:      { name: 'Fidget',        price: 5, icon: '🔄', desc: 'Reroll one of your dice once per round, before you bid.' },
  counter:     { name: 'Counter',       price: 4, icon: '🧮', desc: 'Shows the odds that the current bid is true.' },
  taxCollector:{ name: 'Tax Collector', price: 6, icon: '💰', desc: '+1 chip every time an opponent loses a die.' },
  lastStand:   { name: 'Last Stand',    price: 6, icon: '🔥', desc: 'With one die left, it counts twice.' },
  coldEyes:    { name: 'Cold Eyes',     price: 5, icon: '🥶', desc: '2 more stares at every table.' },
  oldFriend:   { name: 'Old Friend',    price: 7, icon: '📖', desc: 'You already know what everyone’s tell is.' },
  silverTongue:{ name: 'Silver Tongue', price: 6, icon: '🪶', desc: 'If you’re caught swearing to a lie, you lose one die, not two.' },
  goodName:    { name: 'Good Name',     price: 6, icon: '🎩', desc: 'You start every table Trusted, whatever you did before.' },
  rabbitFoot:  { name: 'Lucky Sock',    price: 6, icon: '🧦', desc: 'The next table you lose costs no heart. Then the sock wears out.' },
  spareDie:    { name: 'Spare Die',     price: 9, icon: '🎲', desc: 'Start every table with one extra standard die.' }
};

export const TRICKS = {
  peek:   { name: 'Peek',        price: 3, icon: '👁️', desc: 'See all of one player’s dice this round.' },
  shake:  { name: 'Shake Again', price: 3, icon: '🎲', desc: 'Reroll all your dice, before you bid.' },
  swap:   { name: 'Swap',        price: 3, icon: '🔀', desc: 'Trade one of your dice blind with the next player.' },
  freeze: { name: 'Freeze',      price: 3, icon: '🧊', desc: 'Use with a bid: the next player must call Liar or raise the count by 2.' },
  truth:  { name: 'Truth Syrup', price: 4, icon: '🍯', desc: 'Find out for certain if the last bidder is bluffing.' },
  nudge:  { name: 'Nudge',       price: 3, icon: '👉', desc: 'Turn one of your dice up by one, before you bid. A 6 becomes a 1.' }
};

export const BOSSES = {
  dealer: { name: 'The Dealer',    curse: 'noWilds',   desc: 'No wild 1s at this table.' },
  double: { name: 'Madame Double', curse: 'raiseTwo',  desc: 'Every raise must add at least 2 to the count.' },
  shade:  { name: 'The Shade',     curse: 'hideSixes', desc: 'Your own 6s are hidden from you.' },
  vane:   { name: 'The Weathercock', curse: 'changeFace', desc: 'Every raise must change to a different face.' },
  thunder:{ name: 'Ma Thunder',    curse: 'doubleLoss', desc: 'Every lost call costs two dice, for everyone.' },
  fog:    { name: 'Old Fogbound',  curse: 'fog',       desc: 'Two of your dice stay hidden from you.' }
};
/** Who can be waiting at the end of each act. One of the pair is picked for each run. */
export const BOSS_POOL = { 1: ['dealer', 'vane'], 2: ['double', 'thunder'], 3: ['shade', 'fog'] };

export const PERSONALITIES = {
  cautious:     { name: 'Cautious',     callBelow: 0.48, bluff: 0.05, spot: 0.10 },
  bluffer:      { name: 'Bluffer',      callBelow: 0.30, bluff: 0.40, spot: 0.05 },
  statistician: { name: 'Statistician', callBelow: 0.42, bluff: 0.10, spot: 0.25 },
  copycat:      { name: 'Copycat',      callBelow: 0.40, bluff: 0.15, spot: 0.10 },
  boss:         { name: 'Boss',         callBelow: 0.44, bluff: 0.18, spot: 0.30 },
  // Table 1 regulars: careful callers who open low and rarely bluff, so new players can find their feet.
  rookie:       { name: 'Rookie',       callBelow: 0.57, bluff: 0.03, spot: 0 }
};

export const NAMES = [['Moss', 'cautious'], ['Vex', 'bluffer'], ['Abacus', 'statistician'], ['Parrot', 'copycat'],
  ['Juniper', 'statistician'], ['Bramble', 'bluffer'], ['Nettle', 'cautious'], ['Tansy', 'copycat'],
  ['Sorrel', 'bluffer'], ['Pip', 'cautious']];

/* Mannerisms. For each run every regular gets one of these as their real tell: they do it far more
   often when their bid is shaky. The rest are just habits, so you have to work out which is which. */
export const TICS = {
  ear:   { text: 'twitches',          name: 'Twitching' },
  cup:   { text: 'peeks at the cup',  name: 'Peeking at the cup' },
  drum:  { text: 'drums the table',   name: 'Drumming the table' },
  gulp:  { text: 'gulps',             name: 'Gulping' },
  blink: { text: 'blinks a lot',      name: 'Blinking a lot' },
  lean:  { text: 'leans back',        name: 'Leaning back' }
};
// How often the tell shows: [on a shaky bid, on an honest one].
const TELL_RATE = { rookie: [0.95, 0.04], cautious: [0.8, 0.08], bluffer: [0.62, 0.14], statistician: [0.66, 0.08], copycat: [0.72, 0.1], boss: [0.5, 0.14] };

/** Reputation runs from 0 (nobody believes you) to 100. The regulars judge your bids by it. */
export const REP_START = 50;
export function repWord(r) { return r >= 80 ? 'Honest' : r >= 62 ? 'Trusted' : r >= 39 ? 'Unproven' : r >= 20 ? 'Shifty' : 'Crooked'; }

export const STARES = 2;

/** What makes a table worth picking. `dice` changes how many dice one opponent brings. */
export const PERKS = {
  house:  { name: 'House table',     icon: '🍺', dice: 0,  desc: 'The usual pay.' },
  quiet:  { name: 'Quiet corner',    icon: '🕯️', dice: -1, chips: -3, desc: 'One die fewer against you. Pays 3 less.' },
  rich:   { name: 'High rollers',    icon: '💰', dice: 1,  chips: 6, desc: 'One more die against you. Pays 6 more.' },
  charm:  { name: 'The pawnbroker',  icon: '🎁', dice: 1,  charm: true, desc: 'One more die against you. Win a random charm.' },
  medic:  { name: 'The soup table',  icon: '🍲', dice: 1,  heart: true, desc: 'One more die against you. Win a heart back.' },
  tricks: { name: 'The card sharps', icon: '🎴', dice: 0,  chips: -4, trick: true, desc: 'Pays 4 less, but you win a trick.' }
};

/** Harder ways to play, opened one at a time by winning a run. Each one includes those before it. */
export const STAKES = [
  { name: 'House rules',  desc: 'The normal game.' },
  { name: 'Deep pockets', desc: 'From act 2, one opponent brings an extra die.' },
  { name: 'Dear drinks',  desc: 'Everything in the back room costs 1 more.' },
  { name: 'Thin skin',    desc: 'You start with 2 hearts.' },
  { name: 'Stone faces',  desc: 'The regulars show their tells far less often.' }
];

// The run: 3 acts of 3 tables, each act ending at a boss table. `opps` = dice per opponent.
// Table 1 is played against rookies with no Spot on, so new players can learn the basics.
export const RUN = [
  { act: 1, opps: [3, 3], rookie: true },
  { act: 1, opps: [4, 3] },
  { act: 1, opps: [4, 4], boss: true },
  { act: 2, opps: [4, 4, 3] },
  { act: 2, opps: [4, 4, 4] },
  { act: 2, opps: [5, 4, 4], boss: true },
  { act: 3, opps: [5, 4, 4] },
  { act: 3, opps: [5, 5, 4] },
  { act: 3, opps: [5, 5, 5], boss: true }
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
    this.rules = { wild: true, raiseTwo: false, hideSixes: false, noSpot: false, changeFace: false, doubleLoss: false, fog: 0, ...rules };
    this.script = script;
    this.reps = Object.fromEntries(this.players.map(p => [p.id, p.rep ?? REP_START]));
    this.stares = STARES + (this.human?.charms.includes('coldEyes') ? 2 : 0);
    this.tellScale = 1;
    this.fogged = new Set();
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
    this.stared = false;
    this.rf = { fidget: false, doubleDown: false, bidYet: false, trickUsed: false };
    this.known = new Map(); // die id -> face info the human can see on other players' dice
    const h = this.human;
    // Old Fogbound: some of your dice are hidden from you, but you always see at least one.
    this.fogged = new Set(this.rules.fog && h && !h.out ? this.R.shuffle(h.dice).slice(0, Math.min(this.rules.fog, h.dice.length - 1)).map(d => d.id) : []);
    if (h && !h.out && h.charms.includes('cardSharp')) {
      const pool = this.alive().filter(p => p !== h).flatMap(p => p.dice);
      if (pool.length) { const d = this.R.pick(pool); this.known.set(d.id, true); }
    }
    return this;
  }

  /** Is one of your own dice hidden from you by a boss's curse? */
  isHidden(d) { return this.fogged.has(d.id) || (this.rules.hideSixes && d.face === 6 && d.type !== 'split'); }

  /** Is `next` a legal bid now? Returns an error message, or '' when legal. */
  checkBid(count, face) {
    if (!this.faces().includes(face)) return 'You can’t bid on that face here.';
    if (!Number.isInteger(count) || count < 1) return 'Bid at least one.';
    const b = this.bid;
    if (!b) return '';
    if (this.rules.changeFace && face === b.face) return 'Change to a different face.';
    const min2 = this.rules.raiseTwo || this.frozen;
    if (min2) return count >= b.count + 2 ? '' : `Raise the count by at least 2 (to ${b.count + 2}).`;
    if (count > b.count || (count === b.count && face > b.face)) return '';
    return 'Raise the count, or keep it and pick a higher face.';
  }

  minBid() {
    const b = this.bid, fs = this.faces();
    if (!b) return { count: 1, face: fs[0] };
    if (this.rules.raiseTwo || this.frozen) return { count: b.count + 2, face: this.rules.changeFace ? fs.find(f => f !== b.face) : b.face };
    const higher = fs.find(f => f > b.face);
    return higher ? { count: b.count, face: higher } : { count: b.count + 1, face: fs.find(f => !this.rules.changeFace || f !== b.face) };
  }

  doBid(pid, count, face, { freeze = false, swear = false } = {}) {
    if (this.phase !== 'bidding' || this.players[this.turn].id !== pid) throw new Error('Not your turn');
    const err = this.checkBid(count, face); if (err) throw new Error(err);
    const p = this.players[this.turn];
    const shaky = shakyBid(this, p, count, face);
    this.bid = { count, face, by: pid, swear: !!swear };
    if (p.tell) this.bid.tic = pickTic(p, shaky, this.R, this.tellScale);
    this.bids.push({ ...this.bid, shaky, total: this.trueTotal(face) });
    this.stared = false;
    this.frozen = !!freeze;
    if (p.human) { this.rf.bidYet = true; if (swear) this.rf.sworn = true; }
    // Double Down: the human may raise again straight away, once per round.
    if (p.human && p.charms.includes('doubleDown') && !this.rf.doubleDown && !freeze) {
      this.doubleArmed = true; this.rf.doubleDown = true;
      return { type: 'bid', pid, count, face, again: true, bid: this.bid };
    }
    this.doubleArmed = false;
    this.turn = this.nextAlive(this.turn);
    return { type: 'bid', pid, count, face, tic: this.bid.tic, swear: this.bid.swear, bid: this.bid };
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
    const res = { kind, caller: caller.id, bidder: bidder.id, bid: { count, face }, total, perPlayer, chips: 0, notes: [], losers: [], lost: [], gainer: null, shattered: [], sworn: !!this.bid.swear, bluffs: 0, repDelta: 0 };
    const h = this.human;
    if (kind === 'liar') {
      const loser = total >= count ? caller : bidder;
      res.correct = total < count;
      // Two dice ride on a sworn bid, whichever side is wrong.
      const soft = loser === h && loser === bidder && h.charms.includes('silverTongue');
      this._lose(loser, res, this.rules.doubleLoss || (res.sworn && !soft) ? 2 : 1);
      if (h && caller === h && res.correct) { res.chips += 1; res.notes.push('+1 chip for a correct call'); }
    } else {
      res.correct = total === count;
      if (res.correct) {
        this._gain(caller, res);
        if (h && caller === h) {
          const pay = h.charms.includes('spotSniper') ? 6 : 2;
          res.chips += pay; res.notes.push(`+${pay} chips for spot on`);
        }
      } else this._lose(caller, res, this.rules.doubleLoss ? 2 : 1);
    }
    this._reputation(res);
    // Bluffs that weren't caught this round pay a chip each, and Poker Face pays more.
    if (h) {
      const got = this.bids.filter((b, i) => b.by === h.id && b.total < b.count && !(i === this.bids.length - 1 && kind === 'liar'));
      res.bluffs = got.length;
      if (got.length) {
        const pay = Math.min(2, got.length); res.chips += pay; res.notes.push(`+${pay} for ${got.length === 1 ? 'a bluff' : 'bluffs'} you got away with`);
        if (h.charms.includes('pokerFace')) { res.chips += 3 * got.length; res.notes.push(`+${3 * got.length} Poker Face`); }
      }
      if (this.bid.by === h.id && this.bid.swear && total >= count) { res.chips += 2; res.notes.push('+2 for keeping your word'); }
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

  _lose(p, res, n = 1) {
    const h = this.human;
    if (p === h && h.charms.includes('thickSkin') && !this.thickSkinUsed) {
      this.thickSkinUsed = true; res.saved = p.id; res.notes.push('Thick Skin saved you'); return;
    }
    const face = this.bid.face;
    res.losers.push(p.id);
    for (let k = 0; k < n && p.dice.length; k++) {
      let i = p.dice.findIndex(d => d.type === 'glass' && dieCount(d, p.dice, face, this.rules.wild) > 0);
      const shatters = i >= 0;
      if (!shatters) { i = p.dice.findIndex(d => d.type === 'standard'); if (i < 0) i = p.dice.length - 1; }
      const [d] = p.dice.splice(i, 1);
      if (shatters) res.shattered.push({ pid: p.id, die: d }); else p.lost.push(d);
      res.lost.push({ pid: p.id, die: d });
      if (h && p !== h && h.charms.includes('taxCollector')) { res.chips += 1; res.notes.push('+1 Tax Collector'); }
    }
    if (!p.dice.length) { p.out = true; res.eliminated = p.id; }
  }
  /** Everyone's dice are on show, so everyone's bids can be judged. Being caught costs the most. */
  _reputation(res) {
    this.bids.forEach((b, i) => {
      const called = i === this.bids.length - 1 && res.kind === 'liar', lie = b.total < b.count;
      const d = called ? (lie ? -12 : 9) : (lie ? -4 : 3);
      const was = this.reps[b.by] ?? REP_START;
      this.reps[b.by] = Math.max(0, Math.min(100, was + d));
      if (b.by === this.human?.id) res.repDelta += this.reps[b.by] - was;
    });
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

  trickNudge(dieIdx) {
    const d = this.human.dice[dieIdx];
    if (!this.canPreBid()) throw new Error('Use it before you bid');
    if (d.type === 'lead' || d.type === 'echo') throw new Error('That die won’t budge');
    d.face = d.face % 6 + 1;
    if (d.type === 'split' && d.face2 === d.face) d.face2 = d.face2 % 6 + 1;
  }
  /** The last bid, when it's a regular's and can be read. */
  readable() { const b = this.bids.at(-1); const p = b && this.players.find(q => q.id === b.by); return p && !p.human && p.tell ? { b, p } : null; }
  crackChance(shaky, boss = false) { return shaky ? (boss ? 0.75 : 0.88) : (boss ? 0.22 : 0.14); }
  canStare() { return this.phase === 'bidding' && this.stares > 0 && !this.stared && !!this.readable(); }
  /** Stare the last bidder down. Bluffers usually crack, but honest ones sometimes squirm too. */
  stare() {
    if (!this.canStare()) throw new Error('Nobody to stare at');
    const { b, p } = this.readable(), boss = p.personality === 'boss';
    this.stares--; this.stared = true;
    const cracked = this.R() < this.crackChance(b.shaky, boss);
    return { id: p.id, cracked };
  }
  /** Truth Syrup: no guessing. */
  trickTruth() { const r = this.readable(); if (!r) throw new Error('Nobody has bid yet'); return { id: r.p.id, bluffing: r.b.total < r.b.count, shaky: r.b.shaky }; }

  /** Odds the current bid is true, from the human's point of view. */
  humanOdds() {
    const h = this.human; if (!this.bid || !h) return null;
    const { count, face } = this.bid, wild = this.rules.wild;
    let mine = 0; const hidden = [];
    for (const d of h.dice) {
      if (this.isHidden(d)) { hidden.push(d); continue; }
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

  /* --- save --- */

  /** Everything needed to carry on from the start of the next round. */
  toJSON() {
    const { players, rules, starter, round, thickSkinUsed, over, reps, stares, tellScale } = this;
    return { players, rules, starter, round, thickSkinUsed, over, reps, stares, tellScale, rs: this.R.save() };
  }
  static fromJSON(o) {
    const t = new Table({ players: o.players, rules: o.rules, R: rng(0).load(o.rs), starter: o.starter });
    t.players.forEach((p, i) => { p.lost = o.players[i].lost; p.out = o.players[i].out; for (const d of [...p.dice, ...p.lost]) dieId = Math.max(dieId, d.id); });
    return Object.assign(t, { round: o.round, thickSkinUsed: o.thickSkinUsed, over: o.over, reps: o.reps, stares: o.stares, tellScale: o.tellScale });
  }
}

/** From the bidder's own seat, is this bid a stretch? That's what the tells give away. */
function shakyBid(t, p, count, face) {
  const own = playerCount(p, face, t.rules.wild);
  if (own >= count) return false;
  const hidden = t.alive().filter(q => q !== p).flatMap(q => q.dice);
  const pTrue = countDist(hidden, face, t.rules.wild).slice(count - own).reduce((a, b) => a + b, 0);
  return own === 0 || pTrue < 0.45;
}
export function pickTic(p, shaky, R, scale) {
  const [lie, honest] = TELL_RATE[p.personality] || TELL_RATE.statistician;
  if (R() < (shaky ? lie * scale : honest)) return p.tell;
  // Other habits come and go whatever they're holding.
  return R() < 0.3 ? R.pick(Object.keys(TICS).filter(k => k !== p.tell)) : null;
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
      if (me.human && t.isHidden?.(d)) { hidden.push(d); continue; }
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
  // Bids are information: someone who bid a face probably holds one, if you believe them.
  const trust = id => { const q = t.players.find(x => x.id === id); return q?.personality && !q.human ? 0.4 : 0.1 + 0.6 * (t.reps?.[id] ?? REP_START) / 100; };
  const dists = {};
  const dist = f => {
    if (dists[f]) return dists[f];
    const base = countDist(hidden, f, wild);
    const claims = [...new Set((t.bids || []).filter(b => b.face === f && b.by !== me.id).map(b => b.by))].slice(-2);
    if (!claims.length || unknown < 2) return dists[f] = base;
    // Believed claims turn one hidden die into a sure hit.
    let d = base;
    for (const id of claims) {
      const sure = [0, ...countDist(hidden.slice(1), f, wild)], c = trust(id) * 0.55;
      d = Array.from({ length: Math.max(d.length, sure.length) }, (_, k) => (1 - c) * (d[k] || 0) + c * (sure[k] || 0));
    }
    return dists[f] = d;
  };
  const pTrue = (c, f) => { const need = c - own(f); if (need <= 0) return 1; return dist(f).slice(need).reduce((a, b) => a + b, 0); };
  const pExact = (c, f) => dist(f)[c - own(f)] || 0;
  const b = t.bid;

  if (b) {
    const pt = pTrue(b.count, b.face);
    const spotOk = !t.rules.noSpot;
    // A liar's reputation gets you called sooner; a good name buys some slack. Two dice on a sworn bid makes callers careful.
    const last = t.players.find(q => q.id === b.by);
    let callBelow = P.callBelow;
    if (last && (last.human || last.personality === 'player')) callBelow += (REP_START - (t.reps?.[b.by] ?? REP_START)) / 50 * 0.13;
    if (b.swear) callBelow *= last?.human ? 0.5 + 0.35 * (1 - (t.reps?.[b.by] ?? REP_START) / 100) : 0.7;
    if (pt < callBelow) {
      if (spotOk && pExact(b.count, b.face) > 0.3 && R() < P.spot) return { action: 'spot' };
      return { action: 'liar' };
    }
    if (spotOk && pExact(b.count, b.face) > 0.36 && R() < P.spot * 0.5) return { action: 'spot' };
  }

  // Bold regulars sometimes swear on a bid, whether it's true or not.
  const swears = k => !!t.swearing && (me.personality === 'bluffer' || me.personality === 'boss') && R() < k;

  // Candidate raises.
  const min = t.minBid();
  const cands = [];
  for (let c = min.count; c <= min.count + 3; c++) for (const f of t.faces()) {
    if (t.checkBid(c, f) === '') cands.push({ c, f, p: pTrue(c, f), mine: own(f) });
  }
  if (!cands.length) return { action: 'liar' };

  if (R() < P.bluff) {
    // A lie worth telling: a face they barely hold, but one that could still be believed.
    const lies = cands.filter(x => x.mine <= (me.dice.length > 3 ? 1 : 0) && x.p > 0.12 && x.p < 0.6 && x.c <= min.count + 1);
    if (lies.length) { const x = R.pick(lies); return { action: 'bid', count: x.c, face: x.f, swear: swears(0.1) }; }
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
  return { action: 'bid', count: best.c, face: best.f, swear: best.p > 0.6 && swears(0.12) };
}

/* ------------------------------------------------------------------ Run */

export class Run {
  constructor(seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, { stake = 0, daily = null } = {}) {
    this.seed = seed;
    this.stake = stake;
    this.daily = daily;      // 'YYYY-MM-DD' for the daily run
    this.index = 0;
    this.tries = 0;          // tables sat down at, so a retry gets fresh dice
    this.hearts = stake >= 3 ? HEARTS - 1 : HEARTS;
    this.chips = START_CHIPS;
    this.bag = Array.from({ length: START_DICE }, () => makeDie());
    this.charms = [];
    this.tricks = [];
    this.rep = REP_START;
    this.notes = {};         // what you've seen each regular do: { Moss: { ear: [shown, bluffing] } }
    this.stats = { tablesWon: 0, challengesWon: 0, bluffs: 0, chipsEarned: 0, caught: 0, diceLeft: 0 };
    this.shop = null;
    this.table = null;
    this.status = 'map'; // map | table | shop | won | lost
    this._cast();
    this.rollDoors();
  }

  /** Who this run's bosses are, and which mannerism gives each regular away. */
  _cast() {
    const R = rng(mixSeed(this.seed, 77)), tics = Object.keys(TICS);
    this.bosses = Object.fromEntries([1, 2, 3].map(a => [a, R.pick(BOSS_POOL[a])]));
    this.tells = Object.fromEntries([...NAMES.map(n => n[0]), ...Object.values(BOSSES).map(b => b.name)].map(n => [n, R.pick(tics)]));
  }

  get spec() { return RUN[this.index]; }
  get bossKey() { return this.spec?.boss ? this.bosses[this.spec.act] : null; }
  get boss() { return this.bossKey ? BOSSES[this.bossKey] : null; }

  /** The tables on offer next: two to choose from, except at table 1 and at a boss. */
  rollDoors() {
    const s = this.spec; this.doors = []; this.door = 0;
    if (!s) return;
    const R = rng(mixSeed(this.seed, 11, this.index));
    const pool = R.shuffle(NAMES).map(n => n[0]);
    const one = s.rookie || s.boss;
    let perks = ['house'];
    if (!one) {
      const list = ['house', 'quiet', 'rich', 'tricks'];
      if (this.charms.length < 5) list.push('charm');
      if (this.hearts < HEARTS) list.push('medic', 'medic');
      perks = [R.pick(list)];
      perks.push(R.pick(list.filter(k => k !== perks[0])));
    }
    for (const perk of perks) {
      const dice = [...s.opps];
      if (this.stake >= 1 && s.act >= 2) dice[dice.length - 1]++;
      const d = PERKS[perk].dice;
      if (d > 0) dice[dice.indexOf(Math.min(...dice))]++; else if (d < 0) dice[dice.indexOf(Math.max(...dice))]--;
      const names = pool.splice(0, dice.length);
      if (s.boss) names[0] = this.boss.name;
      this.doors.push({ perk, dice, names });
    }
  }

  newTable(door = this.door) {
    const s = this.spec, bk = this.bossKey, d = this.doors[door] || this.doors[0];
    this.door = door;
    const R = rng(mixSeed(this.seed, 23, this.index, this.tries++));
    const opps = d.dice.map((n, i) => {
      const name = d.names[i], boss = i === 0 && bk;
      return { id: 'ai' + i, name, personality: boss ? 'boss' : s.rookie ? 'rookie' : NAMES.find(x => x[0] === name)[1], ...(boss ? { boss } : {}), tell: this.tells[name], dice: Array.from({ length: n }, () => makeDie()) };
    });
    if (this.charms.includes('goodName')) this.rep = Math.max(this.rep, 70);
    const human = { id: 'you', name: 'You', human: true, rep: this.rep, dice: this.bag.map(x => ({ ...x })), charms: [...this.charms] };
    if (this.charms.includes('spareDie')) human.dice.push(makeDie());
    const curse = this.boss?.curse;
    const rules = { wild: curse !== 'noWilds', raiseTwo: curse === 'raiseTwo', hideSixes: curse === 'hideSixes', changeFace: curse === 'changeFace', doubleLoss: curse === 'doubleLoss', fog: curse === 'fog' ? 2 : 0, noSpot: !!s.rookie };
    this.status = 'table';
    this.table = new Table({ players: [human, ...opps], rules, R, starter: R.int(opps.length + 1) });
    this.table.swearing = !s.rookie;
    if (this.stake >= 4) this.table.tellScale = 0.55;
    return this.table;
  }

  /** Apply a resolved round's money, shattered glass and reputation to the run, and take notes on everyone's habits. */
  applyRound(res) {
    if (res.chips) { this.chips += res.chips; this.stats.chipsEarned += res.chips; }
    if (res.caller === 'you' && res.correct) this.stats.challengesWon++;
    if (res.bidder === 'you' && res.kind === 'liar' && res.correct) this.stats.caught++;
    this.stats.bluffs += res.bluffs || 0;
    for (const s of res.shattered) if (s.pid === 'you') {
      const i = this.bag.findIndex(d => d.id === s.die.id);
      if (i >= 0) this.bag[i] = makeDie();
    }
    this.rep = this.table.reps.you;
    for (const b of this.table.bids) if (b.tic) {
      const p = this.table.players.find(q => q.id === b.by); if (!p) continue;
      const n = (this.notes[p.name] ||= {})[b.tic] ||= [0, 0];
      n[0]++; if (b.shaky) n[1]++;
    }
  }

  /** What you know about a regular's habits: [{ tic, shown, bluffing, tell }], likeliest tell first. */
  notesOn(name) {
    const known = this.charms.includes('oldFriend') ? this.tells[name] : null;
    const list = Object.entries(this.notes[name] || {}).map(([tic, [shown, bluffing]]) => ({ tic, shown, bluffing, tell: known ? tic === known : shown >= 2 && bluffing / shown >= 0.75 }));
    if (known && !list.some(n => n.tic === known)) list.push({ tic: known, shown: 0, bluffing: 0, tell: true });
    return list.sort((a, b) => b.tell - a.tell || b.bluffing - a.bluffing || b.shown - a.shown);
  }

  score() {
    const s = this.stats;
    const n = s.tablesWon * 100 + s.diceLeft * 10 + s.challengesWon * 15 + s.bluffs * 20 + (this.status === 'won' ? 300 + this.hearts * 100 : 0);
    return Math.round(n * (1 + 0.25 * this.stake));
  }

  /** Finish the current table. Returns the payout breakdown when won. */
  finishTable(won) {
    if (won) {
      const h = this.table.human, perk = PERKS[this.doors[this.door]?.perk] || PERKS.house, prizes = [];
      const lines = [['Table won', 5], ['Dice left', h.dice.length]];
      if (perk.chips) lines.push([perk.name, perk.chips]);
      if (this.charms.includes('hoarder')) lines.push(['Hoarder', Math.min(5, Math.floor(this.chips / 5))]);
      const total = lines.reduce((n, l) => n + l[1], 0);
      this.chips += total; this.stats.chipsEarned += total; this.stats.tablesWon++; this.stats.diceLeft += h.dice.length;
      const R = rng(mixSeed(this.seed, 31, this.index));
      if (perk.heart && this.hearts < HEARTS) { this.hearts++; prizes.push('❤ A heart back'); }
      if (perk.charm && this.charms.length < 5) { const k = R.pick(Object.keys(CHARMS).filter(c => !this.charms.includes(c))); this.charms.push(k); prizes.push(`${CHARMS[k].icon} ${CHARMS[k].name}`); }
      if (perk.trick) {
        const k = R.pick(Object.keys(TRICKS));
        if (this.tricks.length < 2) { this.tricks.push(k); prizes.push(`${TRICKS[k].icon} ${TRICKS[k].name}`); }
        else { this.chips += 3; prizes.push('Tricks full: +3 chips instead'); }
      }
      this.table = null;
      this.index++;
      if (this.index >= RUN.length) { this.status = 'won'; return { lines, total, prizes, runWon: true }; }
      this.rollDoors();
      this.openShop();
      return { lines, total, prizes };
    }
    this.table = null;
    const sock = this.charms.indexOf('rabbitFoot');
    if (sock >= 0) { this.charms.splice(sock, 1); this.status = 'map'; return { lost: true, hearts: this.hearts, sock: true }; }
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
  price(n) { return n + (this.stake >= 2 ? 1 : 0); }
  rollShop() {
    const R = rng(mixSeed(this.seed, 41, this.index, this.shop.rerolls));
    const charmPool = Object.keys(CHARMS).filter(k => !this.charms.includes(k));
    const diePool = Object.keys(DIE_TYPES).filter(k => k !== 'standard');
    const offers = [];
    const used = new Set();
    while (offers.length < 3) {
      const isDie = R() < 0.45 || !charmPool.length;
      const key = isDie ? R.pick(diePool) : R.pick(charmPool);
      if (used.has(key)) continue; used.add(key);
      offers.push(isDie ? { kind: 'die', key, price: this.price(DIE_TYPES[key].price) } : { kind: 'charm', key, price: this.price(CHARMS[key].price) });
    }
    this.shop.offers = offers;
    this.shop.tricks = R.shuffle(Object.keys(TRICKS)).slice(0, 2).map(key => ({ kind: 'trick', key, price: this.price(TRICKS[key].price) }));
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
    const { seed, stake, daily, index, tries, hearts, chips, bag, charms, tricks, rep, notes, stats, status, shop, table, doors, door } = this;
    return { v: 2, seed, stake, daily, index, tries, hearts, chips, bag, charms, tricks, rep, notes, stats, status, shop, table: status === 'table' ? table : null, doors, door };
  }
  static fromJSON(o) {
    const r = new Run(o.seed, { stake: o.stake || 0, daily: o.daily || null });
    for (const k of ['index', 'tries', 'hearts', 'chips', 'bag', 'charms', 'tricks', 'rep', 'notes', 'status', 'shop']) if (o[k] !== undefined) r[k] = o[k];
    Object.assign(r.stats, o.stats);
    if (o.doors?.length) { r.doors = o.doors; r.door = o.door || 0; } else r.rollDoors(); // saves from before v9 had no doors
    if (o.status === 'table' && o.table) { r.table = Table.fromJSON(o.table); r.table.swearing = !r.spec.rookie; }
    else if (o.status === 'table') r.status = 'map';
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
