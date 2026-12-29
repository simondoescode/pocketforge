// Who is in the game when everyone has their own phone: the lobby, seats, dropping out, coming back and pausing for
// everybody. One phone, the host, runs the match. If it goes, the next phone carries on from the start of that turn.
import * as net from './net.js';
import { fresh } from './workers.js';
import { Match } from './rules.js';
import { Caster, Far } from './far.js';

export class Party {
  // ui: { me() → { pid, name, look }, lobby(), begin(M), back(), halt(), ended(text), done(M), said(from, m) }
  constructor(ui) { this.ui = ui; this.reset(); }
  reset() { this.sent = new Map(); this.on = false; this.M = null; this.me = 0; this.list = []; this.halts = new Map(); this.saved = null; this.cast = null; }
  get host() { return this.on && !this.M?.far && (!!this.M || net.hosting()); }
  get halted() { return this.halts.size > 0; }

  // ---- getting together ----
  open(saved, note) { this.leave(); this.on = true; this.saved = saved || null; net.open(this.events(), note); }
  invited() { this.leave(); this.on = true; net.open(this.events()); net.accept(); }
  leave() { net.leave(); this.reset(); }
  // The first phone in. With a saved game it carries on with that, once somebody is back.
  begin() { const { pid, name, look } = this.ui.me(); if (this.saved) this.take(this.saved, this.saved.net.me); else this.list = [{ pid, name, look, seat: 0 }]; net.host(); }
  start() { this.play(new Match({ players: this.list.map(p => ({ ...p })), mode: 'live' })); }
  again() { const S = this.M.S; this.play(new Match({ players: S.players.map(({ pid, name, look, seat, away, wins }) => ({ pid, name, look, seat, wins, gone: away })), mode: 'live', order: [...S.order.slice(1), S.order[0]] })); }
  play(M) { M.S.players.forEach((p, i) => { if (p.gone) M.away(i, true); delete p.gone; }); this.M = M; this.cast = new Caster(M, Math.round(net.now()), net); this.halts.clear(); this.me = M.S.players.findIndex(p => p.seat === net.seat() && !p.away); this.tell(); net.keepSeat({}); this.ui.begin(M); }
  tell() { this.hang(); this.M.S.players.forEach((p, i) => { if (i !== this.me && !p.away) net.to(p.seat, this.cast.whole({ me: i, halts: [...this.halts] })); }); }
  // Run a match that this phone was only watching, or had saved.
  take(mark, me, still = []) {
    const M = Match.load(mark); M.S.players[me].seat = net.connected() ? net.seat() : 0; M.S.players[me].away = false; this.M = M; this.me = me; this.halts.clear(); M.S.players.forEach((p, i) => { if (i !== me && !still.includes(p.seat)) M.away(i, true); }); M.events.length = 0;
    this.cast = new Caster(M, Math.round(net.now()), net); this.alone(); this.tell(); this.ui.begin(M);
  }
  alone() { if (this.M.here.length < 2) this.halts.set(this.me, 'alone'); else for (const [i, w] of this.halts) if (w === 'alone') this.halts.delete(i); this.spread(); }
  letIn() { if (net.connected()) net.more(); else { this.M.S.players[this.me].seat = 0; net.letIn(this.events(), net.now()); } }

  // ---- pausing, for everybody ----
  halt(why) { if (!this.M) return; if (this.M.far) net.toHost({ T: 'halt', why }); else this.mark(this.me, why); }
  mark(i, why) { if (why === 'go') { for (const [k, w] of [...this.halts]) if (w === 'paused' || w === 'locked' && k !== this.me) this.halts.delete(k); } else if (!why) { if (this.halts.get(i) === 'locked') this.halts.delete(i); } else if (this.halts.get(i) !== 'alone') this.halts.set(i, why); this.spread(); }
  spread() { if (this.host) net.send({ T: 'halts', L: [...this.halts] }); this.ui.halt(); }

  // ---- paintings: each goes to each phone once, and never with the state of the game ----
  give(seat, looks) { const S = this.sent.get(seat) || new Set(); this.sent.set(seat, S); for (const { p } of looks) { const d = p && !S.has(p) && this.ui.art.data(p); if (d) { S.add(p); net.to(seat, { T: 'art', d }); } } }
  // On the host: whatever each phone hasn't got yet.
  hang() { const L = this.M ? this.M.S.players.filter(p => !p.away) : this.list, looks = (this.M?.S.players || this.list).map(p => p.look); for (const p of L) if (p.seat !== net.seat()) this.give(p.seat, looks); }

  // ---- after every step on the host ----
  after(events) { this.cast?.after(events); }

  hello(from, m) {
    if (m.fresh) this.sent.delete(from);
    const M = this.M; if (!M) {
      let p = this.list.find(q => q.pid === m.pid); if (!p) { if (this.list.length >= 4) return net.to(from, { T: 'no', why: 'That game is full.' }); this.list.push(p = { pid: m.pid }); }
      Object.assign(p, { name: m.name, look: { ...m.look }, seat: from }); this.colours(); this.hang(); this.share(); return this.ui.lobby();
    }
    const P = M.S.players; let i = P.findIndex(p => p.pid === m.pid); if (i < 0) { i = P.findIndex(p => p.away); if (i >= 0) { const taken = P.filter((p, k) => k !== i).map(p => p.look.c), c = taken.includes(m.look.c) ? P[i].look.c : m.look.c; Object.assign(P[i], { pid: m.pid, name: m.name, look: { ...m.look, c } }); } }
    if (i < 0) return net.to(from, { T: 'no', why: 'That game has already started. Join the next one.' });
    P[i].seat = from; M.away(i, false); this.halts.delete(i); this.halts.delete(this.me); this.alone(); this.cast.dirty = true; this.hang(); net.to(from, this.cast.whole({ me: i, halts: [...this.halts] })); this.ui.back(i);
  }
  // Two players never share a colour. Anyone who hasn't dressed up themselves gets that colour's costume too.
  colours() { const used = new Set(), free = p => [0, 1, 2, 3].filter(c => !used.has(c)).sort((a, b) => this.list.some(q => q !== p && q.look.c === a) - this.list.some(q => q !== p && q.look.c === b))[0]; for (const p of this.list) { if (used.has(p.look.c)) { const c = free(p); p.look = p.look.auto ? { ...fresh(c), auto: true } : { ...p.look, c }; } used.add(p.look.c); } }
  share() { net.send({ T: 'lobby', L: this.list }); }
  // This player has changed their name or clothes in the lobby.
  changed() { const m = this.ui.me(); if (!this.on || this.M) return; if (net.hosting()) { Object.assign(this.list[0], m); this.colours(); this.hang(); this.share(); this.ui.lobby(); } else { this.give(net.hostSeat(), [m.look]); net.toHost({ T: 'hello', ...m }); } }

  events() {
    return {
      joined: () => {}, ready: () => { this.sent.clear(); const m = this.ui.me(); this.give(net.hostSeat(), [m.look]); net.toHost({ T: 'hello', fresh: 1, ...m }); },
      fast: (from, L) => {
        if (L[0] === 1 && this.M?.far) this.M.frame(L); else if (L[0] === 2 && this.host && this.M) { const i = this.seatOf(from); if (i >= 0) this.M.input(i, { k: 'aim', x: L[1], y: L[2], a: L[3] }); }
      },
      message: (from, m) => {
        if (m.T === 'fun') return this.ui.said(from, m); if (m.T === 'art') { const p = this.ui.art.add(m.d), S = this.sent.get(from) || new Set(); this.sent.set(from, S.add(p)); return; }
        if (this.host) {
          if (m.T === 'hello') return this.hello(from, m); const i = this.seatOf(from); if (i < 0) return;
          if (m.T === 'i' && m.m) { if (this.M.input(i, m.m)) this.cast.dirty = true; } else if (m.T === 'halt') this.mark(i, m.why); else if (m.T === 'again' && this.M.S.phase === 'final') this.again(); return;
        }
        if (m.T === 'lobby') { this.list = m.L; this.ui.lobby(); }
        else if (m.T === 'start') { this.me = m.me; this.halts = new Map(m.halts); this.M = new Far(m, m.me, net); net.keepSeat({}); this.ui.begin(this.M); this.ui.halt(); }
        else if (m.T === 'g') this.M?.news(m); else if (m.T === 'halts') { this.halts = new Map(m.L); this.ui.halt(); }
        else if (m.T === 'no') { this.leave(); this.ui.ended(m.why); }
      },
      lost: seat => {
        if (!this.host) return; if (!this.M) { this.list = this.list.filter(p => p.seat !== seat); this.share(); return this.ui.lobby(true); }
        const i = this.seatOf(seat); if (i < 0) return; this.halts.delete(i); this.M.away(i, true); this.cast.dirty = true; this.alone();
      },
      host: mine => { if (!this.M) { this.leave(); return this.ui.ended('The phone that started the game has gone.'); } if (mine && this.M.far) this.take(this.M.save(), this.me, net.seats()); },
      closed: () => { const M = this.M; if (!M) { this.reset(); return this.ui.ended('The other phone has gone.'); } if (M.S.phase === 'final') return; if (M.far) this.take(M.save(), this.me); else this.alone(); }
    };
  }
  seatOf(seat) { return this.M ? this.M.S.players.findIndex(p => p.seat === seat && !p.away) : -1; }
}
