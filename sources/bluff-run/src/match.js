// Match host: runs one table game (dice or cards) for a set of seats that can be
// local, remote (another phone over pf-link) or AI. It holds the authoritative rules
// state and talks to views only through `io`:
//   io.broadcast(msg)   every view, including the host's own
//   io.sendTo(id, msg)  one player's view (private: your hand of cards)
//
// Dice are fair: each phone rolls its own dice and commits a hash before bidding
// (pf-link commit-reveal). The host only learns them when someone calls, and every
// phone checks every reveal. AI dice are rolled by the host.
import { Table, aiDecide, makeDie, rng, TICS, STARES } from './engine.js';
import { CardTable, cardAI } from './cards.js';

export const DICE_EACH = 5;

export class MatchHost {
  constructor({ mode, seats, io, seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, timing = {} }) {
    this.mode = mode;
    this.seats = seats.map(s => ({ ...s }));
    this.io = io;
    this.R = rng(seed);
    this.t = { think: [900, 1800], ready: 20000, reveal: 12000, ...timing };
    this.timers = new Set();
    this.over = false;
  }

  seat(id) { return this.seats.find(s => s.id === id); }
  isAI(id) { return this.seat(id)?.kind === 'ai'; }
  humansIn() { return this.table.players.filter(p => !this.isAI(p.id) && !p.out).map(p => p.id); }
  humans() { return this.seats.filter(s => s.kind !== 'ai' && !s.gone).map(s => s.id); }
  later(ms, fn) { const t = setTimeout(() => { this.timers.delete(t); if (!this.over) fn(); }, ms); this.timers.add(t); return t; }
  clear(t) { clearTimeout(t); this.timers.delete(t); }
  stop() { this.over = true; for (const t of this.timers) clearTimeout(t); this.timers.clear(); }
  think() { const [a, b] = this.t.think; return a + this.R() * (b - a); }

  start() {
    const ps = this.seats.map(s => ({ id: s.id, name: s.name, personality: s.kind === 'ai' ? s.personality || 'statistician' : 'player', ...(s.kind === 'ai' ? { tell: this.R.pick(Object.keys(TICS)) } : {}) }));
    this.stares = Object.fromEntries(ps.map(p => [p.id, STARES]));
    const starter = this.R.int(ps.length);
    this.table = this.mode === 'cards'
      ? new CardTable({ players: ps, R: this.R, starter })
      : new Table({ players: ps.map(p => ({ ...p, dice: Array.from({ length: DICE_EACH }, () => makeDie()) })), rules: { wild: true }, R: this.R, starter });
    this.io.broadcast({ t: 'start', mode: this.mode, seats: this.seats.map(({ id, name, look, kind, personality }) => ({ id, name, look, ai: kind === 'ai', personality })) });
    this.nextRound();
  }

  /** A phone left: an AI regular takes over its seat so the game carries on. */
  dropToAI(id) {
    const s = this.seat(id); if (!s || s.kind === 'ai') return;
    s.kind = 'ai'; s.gone = true; s.personality = s.personality || 'statistician';
    const p = this.table?.players.find(q => q.id === id); if (p) { p.personality = 'statistician'; p.tell = this.R.pick(Object.keys(TICS)); }
    this.io.broadcast({ t: 'note', text: `${s.name} left. An AI regular takes their seat.` });
    // Their seat now plays with the dice the host rolled for it this round.
    if (this.waitingReveal && this.humansIn().every(h => this.reveals.has(h))) this.finishCall();
    if (this.readyFn) this.onReady(id);
    if (this.table && !this.over && this.currentId() === id) this.turn();
  }

  currentId() { return this.table.players[this.table.turn]?.id; }

  nextRound() {
    if (this.mode === 'cards') return this.dealCards();
    const t = this.table;
    t.startRound();
    this.reveals = new Map();
    this.io.broadcast({ t: 'round', round: t.round, counts: Object.fromEntries(t.players.map(p => [p.id, p.dice.length])), out: t.players.filter(p => p.out).map(p => p.id) });
    this.turn();
  }

  dealCards() {
    const t = this.table;
    t.deal();
    this.io.broadcast({ t: 'deal', round: t.round, tableRank: t.tableRank, counts: Object.fromEntries(t.players.map(p => [p.id, p.hand.length])),
      shots: Object.fromEntries(t.players.map(p => [p.id, p.shots.length])), out: t.players.filter(p => p.out).map(p => p.id) });
    for (const p of t.players) if (!this.isAI(p.id) && !p.out) this.io.sendTo(p.id, { t: 'hand', cards: p.hand });
    this.turn();
  }

  /** The last player to act, if they're a regular who can be read: { p, shaky }. */
  readable() {
    const t = this.table, last = this.mode === 'cards' ? t.last : t.bids?.at(-1), p = last && t.players.find(q => q.id === last.by);
    return p?.tell && this.isAI(p.id) ? { p, last, shaky: this.mode === 'cards' ? last.lie : last.shaky } : null;
  }
  stare(id) {
    const r = this.readable();
    if (!r || !(this.stares[id] > 0) || r.last.stared) return;
    r.last.stared = true; this.stares[id]--;
    const cracked = this.R() < (r.shaky ? 0.88 : 0.14);
    this.io.sendTo(id, { t: 'stared', on: r.p.id, cracked, left: this.stares[id] });
  }

  turn() {
    const t = this.table;
    if (this.over) return;
    const p = t.players[t.turn], eye = { stares: this.stares[p.id], canStare: !!this.readable() && this.stares[p.id] > 0 };
    if (this.mode === 'cards') {
      if (t.phase !== 'play') return;
      const o = t.options();
      this.io.broadcast({ t: 'turn', turn: p.id, last: t.last ? { by: t.last.by, n: t.last.cards.length } : null, mustCall: o.mustCall, canCall: o.canCall, canPlay: o.canPlay, ...eye });
    } else {
      if (t.phase !== 'bidding') return;
      this.io.broadcast({ t: 'turn', turn: p.id, bid: t.bid, min: t.minBid(), ...eye });
    }
    if (this.isAI(p.id)) this.later(this.think(), () => this.aiMove(p.id));
  }

  aiMove(id) {
    if (this.currentId() !== id) return;
    const t = this.table;
    if (this.mode === 'cards') {
      const a = cardAI(t, this.R);
      if (a.action === 'call') this.cardCall(id); else this.cardPlay(id, a.cards);
    } else {
      const a = aiDecide(t, this.R);
      if (a.action === 'bid') this.diceBid(id, a.count, a.face);
      else this.diceCall(id, a.action === 'spot' ? 'spot' : 'liar');
    }
  }

  /** An action from a human player's view. */
  onAction(id, a) {
    if (this.over || this.isAI(id)) return;
    // Between a call and the next round nothing can be played: a late or doubled tap is dropped.
    if (this.waitingReveal || this.readyFn) return;
    try {
      if (this.currentId() !== id) throw new Error('Not your turn');
      if (a.k === 'stare') return this.stare(id);
      if (this.mode === 'cards') {
        if (a.k === 'play') this.cardPlay(id, a.cards);
        else if (a.k === 'call') this.cardCall(id);
      } else {
        if (a.k === 'bid') this.diceBid(id, a.count, a.face);
        else if (a.k === 'liar' || a.k === 'spot') this.diceCall(id, a.k);
      }
    } catch (e) { this.io.sendTo(id, { t: 'error', text: e.message }); }
  }

  /* ---------------- dice ---------------- */

  diceBid(id, count, face) {
    const r = this.table.doBid(id, count, face);
    this.io.broadcast({ t: 'bid', by: id, count, face, tic: r.tic });
    this.turn();
  }

  diceCall(id, kind) {
    const t = this.table;
    if (!t.bid) throw new Error('Nothing to challenge');
    if (t.players[t.turn].id !== id) throw new Error('Not your turn');
    this.pending = { id, kind };
    this.waitingReveal = true;
    this.io.broadcast({ t: 'call', by: id, kind, on: t.bid.by, round: t.round });
    this.revealTimer = this.later(this.t.reveal, () => this.finishCall());
    if (!this.humansIn().length) this.finishCall();
  }

  /** A player's revealed dice (already checked against their commit by pf-link). */
  onReveal(id, faces, ok) {
    if (!this.waitingReveal) return;
    this.reveals.set(id, { faces, ok });
    if (this.humansIn().every(h => this.reveals.has(h))) this.finishCall();
  }

  finishCall() {
    if (!this.waitingReveal) return;
    this.waitingReveal = false;
    this.clear(this.revealTimer);
    const t = this.table, cheats = [];
    for (const id of this.humansIn()) {
      const p = t.players.find(q => q.id === id), r = this.reveals.get(id);
      const good = r && r.ok !== false && Array.isArray(r.faces) && r.faces.length === p.dice.length && r.faces.every(f => Number.isInteger(f) && f >= 1 && f <= 6);
      // A phone that won't show its dice, or shows dice that don't match its commit, counts for nothing.
      p.dice.forEach((d, i) => { d.face = good ? r.faces[i] : 0; });
      if (!good) cheats.push(id);
    }
    const dice = Object.fromEntries(t.alive().map(p => [p.id, p.dice.map(d => d.face)]));
    const res = t.challenge(this.pending.id, this.pending.kind);
    const slim = (({ kind, caller, bidder, bid, total, correct, losers, gainer, eliminated, over }) => ({ kind, caller, bidder, bid, total, correct, losers, gainer, eliminated, over }))(res);
    this.io.broadcast({ t: 'result', res: slim, dice, cheats, counts: Object.fromEntries(t.players.map(p => [p.id, p.dice.length])) });
    if (t.over) return this.finish(t.alive()[0]?.id);
    this.waitReady(() => this.nextRound());
  }

  /* ---------------- cards ---------------- */

  cardPlay(id, cardIds) {
    const t = this.table;
    const r = t.play(id, cardIds);
    this.io.broadcast({ t: 'played', by: id, n: r.n, left: r.left, tic: r.tic });
    if (!this.isAI(id)) this.io.sendTo(id, { t: 'hand', cards: t.players.find(p => p.id === id).hand });
    this.turn();
  }

  cardCall(id) {
    const t = this.table;
    const res = t.call(id);
    this.io.broadcast({ t: 'called', ...res, shots: Object.fromEntries(t.players.map(p => [p.id, p.shots.length])) });
    if (t.over) return this.finish(res.winner);
    this.waitReady(() => this.nextRound());
  }

  /* ---------------- flow ---------------- */

  waitReady(fn) {
    this.ready = new Set();
    this.readyFn = fn;
    this.readyTimer = this.later(this.t.ready, () => this.goReady());
    if (!this.humans().length) this.later(1500, () => this.goReady());
  }
  onReady(id) {
    if (!this.readyFn) return;
    this.ready.add(id);
    if (this.humans().every(h => this.ready.has(h))) this.goReady();
  }
  goReady() { const fn = this.readyFn; if (!fn) return; this.readyFn = null; this.clear(this.readyTimer); fn(); }

  finish(winner) {
    this.io.broadcast({ t: 'over', winner });
    this.over = true;
    for (const t of this.timers) clearTimeout(t);
  }
}
