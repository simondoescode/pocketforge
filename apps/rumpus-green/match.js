// Runs one hole for everyone. Every phone works out the same game from the same actions, so only the actions
// travel. Your own putt happens at once; one that arrives late rewinds the game to its moment and replays it.
import { build } from './course.js';
import { start, step, act, copy, checksum, HZ } from './sim.js';

const SAVE = 30, KEEP = 24, OLD = 72;          // steps between saved states, how many to keep, how late an action may be
export class Hole {
  // net: { host, send(msg) } or null on one device. now() gives milliseconds on a clock everyone shares.
  constructor({ n, t0, seed, players, opts }, now, net, onEvent) {
    this.info = { n, t0, seed, players, opts }; this.now = now; this.net = net; this.onEvent = onEvent;
    this.C = build(n); this.S = start(this.C, players, seed, opts); this.log = []; this.saves = [copy(this.S)]; this.seen = new Map(); this.id = Math.floor(Math.random() * 1e9); this.lastSum = 0; this.sums = []; this.asked = 0;
  }
  target() { return Math.floor((this.now() - this.info.t0) * HZ / 1000); }

  // Catch up with the clock.
  update() {
    const to = this.target(); if (to <= this.S.t) return;
    this.run(Math.min(to, this.S.t + HZ * 20));
    if (this.net?.host && this.S.t - this.lastSum > HZ * 2) {
      this.lastSum = this.S.t; const old = this.saves.findLast(s => s.t <= this.S.t - HZ);
      if (old) this.net.send({ T: 'sum', n: this.info.n, t: old.t, c: checksum(old) });
    }
    if (this.sums.length) this.sums = this.sums.filter(m => !this.compare(m));
  }
  run(to) {
    const ev = [], S = this.S; let i = this.log.findIndex(a => a.t >= S.t); if (i < 0) i = this.log.length;
    while (S.t < to) {
      if (S.t % SAVE === 0 && this.saves[this.saves.length - 1].t < S.t) { this.saves.push(copy(S)); if (this.saves.length > KEEP) this.saves.splice(1, 1); }
      while (i < this.log.length && this.log[i].t <= S.t) act(this.C, S, this.log[i++], ev);
      step(this.C, S, ev);
    }
    this.tell(ev);
  }
  // A replay repeats what was already shown, so each thing that happens is only passed on once.
  tell(ev) {
    for (const e of ev) {
      const key = e.k + ':' + (e.p ?? '') + ':' + (e.q ?? ''), last = this.seen.get(key), gap = e.k === 'wall' || e.k === 'bumper' ? 5 : 20;
      if (e.t < this.S.t - HZ * 1.5 || (last !== undefined && Math.abs(e.t - last) < gap)) { if (last === undefined || e.t > last) this.seen.set(key, e.t); if (e.k !== 'over') continue; }
      this.seen.set(key, e.t); this.onEvent(e);
    }
  }
  put(a) {
    const before = (x, y) => x.t - y.t || x.p - y.p || (x.id < y.id ? -1 : 1);
    this.log.push(a); this.log.sort(before);
    if (a.t < this.S.t) this.rewind(a.t);
  }
  rewind(t) {
    const to = this.S.t; let i = this.saves.length - 1; while (i > 0 && this.saves[i].t > t) i--;
    this.saves.length = i + 1; this.S = copy(this.saves[i]); this.run(to);
  }
  // Something a player on this phone did.
  do(a) {
    this.update(); a = { ...a, t: this.S.t, id: (this.net?.me ?? 0) + '.' + ++this.id };
    this.put(a); this.net?.send({ T: 'act', n: this.info.n, a });
    return a;
  }
  // Something another phone did. The host has the last word on when it happened.
  hear(m) {
    if (m.n !== this.info.n) return;
    if (m.T === 'act') {
      let a = m.a; const mine = this.log.find(q => q.id === a.id);
      if (this.net.host) { if (mine) return; this.update(); if (a.t < this.S.t - OLD || a.t > this.S.t + OLD) a = { ...a, t: this.S.t }; this.put(a); this.net.send({ T: 'act', n: m.n, a }); return; }
      if (mine) { if (mine.t === a.t) return; const t = Math.min(mine.t, a.t); this.log = this.log.filter(q => q !== mine); this.log.push(a); this.log.sort((x, y) => x.t - y.t || x.p - y.p || (x.id < y.id ? -1 : 1)); if (t < this.S.t) this.rewind(t); } else this.put(a);
    } else if (m.T === 'sum') this.sums.push(m);
    else if (m.T === 'full') { this.log = m.log; this.saves = [m.S]; this.S = copy(m.S); this.sums = []; this.run(Math.max(m.S.t, this.target())); }
  }
  compare(m) {
    if (this.S.t < m.t) return false;
    const s = this.saves.find(q => q.t === m.t);
    if (s && checksum(s) !== m.c && this.now() - this.asked > 1500) { this.asked = this.now(); this.net.send({ T: 'ask', n: m.n }); }
    return true;
  }
  // Play the whole hole again from its actions: everything that happened, and where every putt started. Null if this
  // phone only has part of it.
  story() {
    if (this.saves[0].t !== 0) return null; const S = copy(this.saves[0]), ev = [], shots = [], end = this.S.over || this.S.t; let i = 0;
    while (S.t < end) {
      while (i < this.log.length && this.log[i].t <= S.t) { const a = this.log[i++], from = a.k === 'shot' ? copy(S) : null; if (act(this.C, S, a, ev) && from) shots.push({ p: a.p, S: from, t: S.t }); }
      const n = ev.length; step(this.C, S, ev); for (let k = n; k < ev.length; k++) if (ev[k].k === 'sunk') { const q = shots.findLast(s => s.p === ev[k].p); if (q) q.sunk = ev[k]; }
    }
    return { ev, shots };
  }
  full() { const S = this.saves.findLast(s => s.t <= this.S.t - OLD) || this.saves[0]; return { T: 'full', n: this.info.n, S, log: this.log }; }
}
