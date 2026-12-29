// The whole game apart from the picture. Everyone gets one go: 30 seconds to build as high as they can, while everybody
// else wrecks it. One phone runs this (the host, when everyone has their own). It counts time in steps of a 60th of a
// second, so pausing is just not stepping.
//
//   (ready) → count → build → hold → result → next player … → final
import { FLOOR, Tower, TUNE, HZ } from './sim.js';
import { DAFT, KINDS, ofType, deal } from './items.js';

// Times are in seconds. Nobody can strike in the last `safe` seconds. Power comes back at one every `refill` seconds.
export const RULES = { build: 30, count: 3, hold: 3.5, result: 3.8, gap: 0.18, clear: 0.7, safe: 3, start: 2, most: 5, refill: 2.2, apart: 0.5, windup: 0.7, smoke: 2.8 };
export const SABOTAGE = {
  pigeon: { name: 'Pigeon', cost: 1, tower: true, aim: true, what: 'Lands on the tower and shoves it', back: 'Tap it three times' },
  gust: { name: 'Gust', cost: 1, tower: true, what: 'Sways the whole tower', back: 'Wait it out, or risk it' },
  smoke: { name: 'Smoke bomb', cost: 1, what: 'Hides the top of the tower', back: 'Swipe to fan it away' },
  grease: { name: 'Grease', cost: 2, what: 'Makes the next thing slippery', back: 'Lay it flat' },
  swap: { name: 'Swap', cost: 2, what: 'Changes the next thing to something daft', back: 'Get rid of it' },
  shoe: { name: 'Shoe', cost: 2, tower: true, aim: true, what: 'Flies wherever you aim it', back: 'Hope' }
};
export const TRICKS = Object.keys(SABOTAGE);
const s = seconds => Math.round(seconds * HZ);

export class Match {
  // players: [{ name, bot, wins, ... }]. mode: 'pass' (one phone goes round) or 'live'. order: who goes when, or random.
  constructor({ players, mode = 'pass', sabotage = true, order }, random = Math.random) {
    this.random = random; this.mode = mode; this.sabotage = sabotage; this.T = new Tower(random); this.events = []; this.pending = []; this.gone = new Map();
    const L = players.map((p, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    this.S = { phase: 'count', t: 0, who: 0, n: 0, item: null, left: 0, smoke: 0, order: order?.length === L.length ? order : L, seq: deal(60, random).map(k => KINDS.indexOf(k)), players: players.map(p => ({ ...p, h: null, power: 0, wins: p.wins || 0, away: false })) };
    this.newTurn(this.S.order[0]);
  }
  say(k, more = {}) { this.events.push({ k, ...more }); }
  to(phase) { this.S.phase = phase; this.S.t = 0; this.say('phase', { phase }); }
  get here() { return this.S.players.map((p, i) => i).filter(i => !this.S.players[i].away); }
  // The one being built now, in metres above the platform.
  get height() { return Math.max(0, this.T.top() - FLOOR); }
  // The tallest so far, or 0.
  get best() { return Math.max(0, ...this.S.players.map(p => p.h || 0)); }
  kind(n) { const q = this.S.seq; return KINDS[q[n % q.length]]; }                // everyone gets the same things in the same order

  // ---- turns ----
  newTurn(who) {
    const S = this.S; S.who = who; S.n = 0; S.item = null; S.gap = 0; S.streak = 0; S.left = s(RULES.build); S.smoke = 0; S.last = null; this.pending = []; this.gone.clear(); this.T = new Tower(this.random);
    for (const p of S.players) { p.power = RULES.start; p.wait = 0; } S.players[who].stack = null; this.to(this.mode === 'pass' ? 'ready' : 'count'); this.mark = this.snapshot();
  }
  next() {
    const S = this.S, i = S.order.find(i => S.players[i].h === null && !S.players[i].away); if (i !== undefined) return this.newTurn(i);
    const W = this.winners(); for (const i of W) S.players[i].wins++; this.to('final');
  }
  winners() { const m = this.best, L = this.S.players.map((p, i) => i).filter(i => this.S.players[i].h !== null && this.S.players[i].h === m); return m > 0 ? L : []; }

  // ---- sabotage ----
  get open() { return this.sabotage && this.S.phase === 'build' && this.S.left > s(RULES.safe); }
  can(i, kind) { const c = SABOTAGE[kind], p = this.S.players[i]; return !!c && this.open && i !== this.S.who && p.power >= c.cost && !(p.wait > 0) && (!c.tower || this.T.items.some(it => !it.air && !this.T.fallen.has(it.id))); }
  strike(i, m) {
    if (!this.can(i, m.kind)) return false; const p = this.S.players[i], T = this.T, d = { kind: m.kind, x: +m.x || 0, y: +m.y || 0, i, t: s(RULES.windup), way: this.random() < 0.5 ? 1 : -1 }; p.power -= SABOTAGE[m.kind].cost; p.wait = s(RULES.apart);
    if (!d.x && SABOTAGE[m.kind].aim) { const L = T.items.filter(it => !it.air && !T.fallen.has(it.id)).sort((a, b) => b.body.getPosition().y - a.body.getPosition().y), q = L[m.kind === 'shoe' ? Math.floor(this.random() * Math.min(3, L.length)) : 0].body.getPosition(); d.x = q.x + (m.kind === 'pigeon' ? (this.random() - 0.5) * 0.8 : 0); d.y = q.y; }
    this.pending.push(d); this.say('windup', { i, trick: d.kind, x: d.x, y: d.y, way: d.way }); return true;
  }
  land(p) {
    const S = this.S, T = this.T, h = S.item;
    if (p.kind === 'pigeon' && !T.pigeon(p.x)) return; if (p.kind === 'gust') T.gust(p.way); if (p.kind === 'smoke') S.smoke = s(RULES.smoke); if (p.kind === 'grease') h.grease = TUNE.grease; if (p.kind === 'shoe') T.shoe(p.x, p.y, p.way);
    if (p.kind === 'swap') { const L = ofType(DAFT).filter(k => k !== h.kind); h.kind = L[Math.floor(this.random() * L.length)]; }
    S.last = { i: p.i, kind: p.kind, t: s(3) }; this.say('strike', { i: p.i, trick: p.kind, x: p.x, y: p.y, way: p.way });
  }

  // ---- what players do. i is who; anything that isn't allowed is ignored ----
  input(i, m) {
    const S = this.S, mine = i === S.who, h = S.phase === 'build' && mine ? S.item : null;
    if (m.k === 'go' && S.phase === 'ready') this.to('count');
    else if (m.k === 'aim' && h) this.hold(m);
    else if (m.k === 'drop' && h && (m.n === undefined || m.n === S.n)) { this.hold(m); this.release(); }
    else if (m.k === 'shoo' && mine) this.T.shoo(m.id);
    else if (m.k === 'fan' && mine && S.smoke > 0) S.smoke = Math.max(0, S.smoke - s(Math.min(1, +m.by || 0)));
    else if (m.k === 'strike') return this.strike(i, m);
    else return false;
    return true;
  }
  hold({ x, y, a }) { const h = this.S.item; if (![x, y, a].every(Number.isFinite)) return; h.x = Math.max(-2.4, Math.min(2.4, x)); h.y = Math.max(0.3, Math.min(this.T.top() + 4, y)); h.a = a; }
  release() { const S = this.S, h = S.item, neat = this.T.neat(h.kind, h.x, this.T.below(h.kind, h.x, h.y, h.a).y, h.a), it = this.T.release(h.kind, h.x, h.y, h.a, h.grease, true); S.item = null; S.n++; S.gap = s(RULES.gap); S.from = h.x; S.streak = neat ? S.streak + 1 : 0; it.neat = neat; this.say('drop', { id: it.id, kind: h.kind, x: h.x, neat: S.streak }); }

  // What is left standing, small enough to send round, for the line-up at the end: kind, x, y and turn, in hundredths.
  stack() { const T = this.T, r = v => Math.round(v * 100); return T.items.filter(it => !T.fallen.has(it.id)).map(it => { const p = it.body.getPosition(); return [KINDS.indexOf(it.kind), r(p.x), r(p.y), r(it.body.getAngle())]; }); }

  // ---- time ----
  step() {
    const S = this.S, T = this.T; S.t++;
    if (S.phase === 'count' && S.t >= s(RULES.count)) { this.to('build'); S.gap = 1; } else if (S.phase === 'build') this.building(); else if (S.phase === 'result' && S.t >= s(RULES.result)) this.next();
    if (T !== this.T || !['build', 'hold', 'result'].includes(S.phase)) return; T.step(); if (S.phase !== 'result') T.firm();
    // Whatever hits the pavement is swept away, and the building goes on.
    for (const e of T.events) { if (e.k === 'fell') { this.gone.set(e.id, s(RULES.clear)); if (S.last) e.by = S.last.i; } this.events.push(e); } T.events.length = 0; for (const [id, t] of this.gone) if (t <= 0) { this.gone.delete(id); T.remove(id); } else this.gone.set(id, t - 1);
    if (S.phase === 'hold' && (S.t >= s(RULES.hold) || S.t > s(1) && !T.moving() && !this.gone.size)) { const p = S.players[S.who], was = this.best; p.h = Math.round(this.height * 10) / 10; p.stack = this.stack(); this.to('result'); this.say('result', { i: S.who, h: p.h, best: p.h > was, first: was === 0 }); this.mark = this.snapshot(); }
  }
  // Power comes back by itself, more slowly the more of them there are.
  charge() { const S = this.S, L = this.here.filter(i => i !== S.who), by = 1 / s(RULES.refill * (0.2 + 0.8 * L.length)); for (const i of L) { const p = S.players[i]; if (p.wait > 0) p.wait--; p.power = Math.min(RULES.most, p.power + by); } }
  building() {
    const S = this.S; S.left--; if (S.smoke) S.smoke--; if (S.last && --S.last.t <= 0) S.last = null;
    this.charge();
    if (!S.item && --S.gap <= 0) { const kind = this.kind(S.n); S.item = { kind, grease: 0, x: S.from || 0, y: this.T.top() + 1.2, a: 0 }; this.say('deal', { kind }); }
    for (const p of [...this.pending]) if (--p.t <= 0 && (S.item || !['grease', 'swap'].includes(p.kind))) { this.pending.splice(this.pending.indexOf(p), 1); this.land(p); }
    if (S.left <= 0) { S.item = null; S.smoke = 0; this.pending = []; this.T.birds = []; this.T.push = null; this.to('hold'); }
  }

  // ---- players leaving and coming back. Somebody who missed their go still gets it if they're back in time ----
  away(i, gone) { const S = this.S, p = S.players[i]; if (!p || p.away === gone) return; p.away = gone; if (gone && this.here.length && i === S.who && ['ready', 'count', 'build', 'hold'].includes(S.phase)) this.next(); }

  // ---- saving: always the start of the go being played, or the end of the last one ----
  snapshot() { return { mode: this.mode, sabotage: this.sabotage, S: JSON.parse(JSON.stringify(this.S)), tower: this.T.save() }; }
  save() { return this.S.phase === 'final' ? this.snapshot() : { ...this.mark, S: { ...this.mark.S, players: this.mark.S.players.map((p, i) => ({ ...p, away: this.S.players[i].away })) } }; }
  static load(d, random = Math.random) {
    const m = Object.create(Match.prototype); m.random = random; m.mode = d.mode; m.sabotage = d.sabotage; m.S = JSON.parse(JSON.stringify(d.S)); m.T = new Tower(random); m.T.load(d.tower); m.events = []; m.pending = []; m.gone = new Map(); m.mark = d; return m;
  }
}
