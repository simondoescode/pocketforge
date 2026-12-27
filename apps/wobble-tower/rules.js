// The whole game apart from the picture: turns, offers, tokens, sabotage windows and scores. One phone runs this (the
// host, when everyone has their own). It counts time in steps of a 60th of a second, so pausing is just not stepping.
//
//   ready → pick → place → settle → bank → (plot) → ready …     collapse → crash → scores     van → scores     … → final
import { Tower, TUNE, HZ } from './sim.js';
import { ITEMS, AWKWARD, DAFT, ofType, offer } from './items.js';

export const RULES = { rounds: 3, items: 15, pick: 5, place: 15, placeFour: 18, window: 4, lastWindow: 12, swapExtra: 5, start: 2, most: 5, slip: 2, knock: 3, passLock: 8, windup: 1.1, smoke: 4 };
export const SABOTAGE = {
  pigeon: { name: 'Pigeon', cost: 1, tower: true, what: 'Lands on the tower and shoves it', back: 'Tap it three times' },
  gust: { name: 'Gust', cost: 1, tower: true, what: 'Sways the whole tower', back: 'Wait for it to pass' },
  smoke: { name: 'Smoke bomb', cost: 1, what: 'Hides the top of the tower', back: 'Swipe to fan it away' },
  grease: { name: 'Grease', cost: 2, what: 'Makes the held item slippery', back: 'Lay it flat' },
  swap: { name: 'Swap', cost: 2, what: 'Changes the item to something daft', back: 'Use the 5 extra seconds' },
  shoe: { name: 'Shoe', cost: 2, tower: true, what: 'Flies wherever you aim it', back: 'Hope' }
};
// After a collapse: seconds to watch it fall, then the replay in slow motion, then who did it.
export const CRASH = { watch: 2.6, replay: 5.8, all: 10.4 };
export const TRICKS = Object.keys(SABOTAGE);
const s = seconds => Math.round(seconds * HZ);

export class Match {
  // players: [{ name, bot, ... }]. mode: 'pass' (one phone goes round) or 'live' (everyone can strike at any time).
  constructor({ players, mode = 'pass', sabotage = true }, random = Math.random) {
    this.random = random; this.mode = mode; this.sabotage = sabotage; this.T = new Tower(random); this.events = []; this.pending = [];
    this.S = { round: 0, phase: 'ready', t: 0, who: 0, count: 0, players: players.map(p => ({ ...p, tokens: 0, pts: 0, total: 0, away: false })) };
    this.newRound();
  }
  say(k, more = {}) { this.events.push({ k, ...more }); }
  to(phase) { this.S.phase = phase; this.S.t = 0; this.say('phase', { phase }); }
  get here() { return this.S.players.map((p, i) => i).filter(i => !this.S.players[i].away); }
  standing(i) { const p = this.S.players[i]; return p.total + p.pts; }
  // Who is behind everyone else, or -1 if that's shared.
  last(of = i => this.standing(i)) { const L = this.here, low = Math.min(...L.map(of)), at = L.filter(i => of(i) === low); return at.length === 1 ? at[0] : -1; }

  // ---- rounds and turns ----
  newRound() {
    const S = this.S; S.round++; S.count = 0; S.recent = []; S.plot = null; S.best = 1; S.over = null; this.T = new Tower(this.random);
    for (const p of S.players) { p.pts = 0; p.tokens = RULES.start; }
    const L = this.here, low = Math.min(...L.map(i => S.players[i].total)), from = S.round === 1 ? L : L.filter(i => S.players[i].total === low); S.who = from[Math.floor(this.random() * from.length)];
    this.newTurn();
  }
  newTurn() {
    const S = this.S; S.item = null; S.offer = null; S.order = []; S.at = -1; S.strikes = 0; S.hitBy = -1; S.smoke = 0; S.result = null; S.lock = false; this.pending = [];
    const p = S.players[S.who]; S.gift = this.here.length > 1 && this.last() === S.who && p.tokens < RULES.most; if (S.gift) p.tokens++;
    this.to('ready'); this.mark = this.snapshot();
  }
  nextPlayer() { const S = this.S, n = S.players.length; for (let i = 1; i <= n; i++) { const j = (S.who + i) % n; if (!S.players[j].away) return j; } return S.who; }
  go() { const S = this.S; S.offer = offer(this.T.items.length, S.recent, this.random); S.recent = [...S.recent, ...S.offer].slice(-6); this.to('pick'); }
  choose(n) {
    const S = this.S, kind = S.offer[n]; S.item = { kind, as: kind, grease: 0, x: 0, y: this.T.top() + 1.3, a: 0 }; S.chose = n; S.left = s(this.here.length === 4 ? RULES.placeFour : RULES.place);
    this.to('place'); this.windows(); this.say('chose', { kind });
  }

  // ---- sabotage ----
  can(i, kind) { const c = SABOTAGE[kind]; return !!c && this.S.players[i].tokens >= c.cost && (!c.tower || this.T.items.length > 0); }
  windows() {
    const S = this.S; S.order = []; S.at = -1; S.opens = -1; S.shuts = 0; if (!this.sabotage) { S.lock = false; return; }
    if (this.mode === 'pass') { S.lock = S.count > 0; S.until = S.lock ? s(RULES.passLock) : 0; if (S.plot) this.pending.push({ ...S.plot, t: s(0.6 + this.random() * (RULES.passLock - 2.2)), i: S.plot.by }); S.plot = null; return; }
    const L = this.here.filter(i => i !== S.who && TRICKS.some(k => this.can(i, k)));
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    S.order = L; S.lock = L.length > 0; S.opens = this.here.length === 2 ? s(1 + this.random() * (RULES.lastWindow - RULES.window - 1)) : s(0.6);
  }
  // The one whose window is open now, or -1.
  get striker() { const S = this.S; return S.phase === 'place' && S.at >= 0 ? S.order[S.at] : -1; }
  openNext() { const S = this.S; S.at++; S.opens = -1; if (S.at < S.order.length) { S.shuts = S.t + s(RULES.window); this.say('window', { i: S.order[S.at] }); } else { S.at = -1; S.order = []; S.lock = false; } }
  strike(i, m) {
    const S = this.S; if (i !== this.striker || !this.can(i, m.kind)) return false;
    S.players[i].tokens -= SABOTAGE[m.kind].cost; this.wind({ kind: m.kind, x: +m.x || 0, y: +m.y || 0, i, t: 0 }); this.openNext(); return true;
  }
  wind(p) {
    const S = this.S, T = this.T, L = T.items, top = L.at(-1)?.body.getPosition();
    if (p.kind === 'pigeon' && !p.x) p.x = (top?.x ?? 0) + (this.random() - 0.5) * 0.8;
    if (p.kind === 'shoe' && !p.y) { const q = L[Math.max(0, L.length - 1 - Math.floor(this.random() * 3))]?.body.getPosition(); p.x = q?.x ?? 0; p.y = q?.y ?? 2; }
    if (p.kind === 'gust' || p.kind === 'shoe') p.way = this.random() < 0.5 ? 1 : -1;
    S.strikes++; p.half = S.strikes >= 3 ? 0.5 : 1; p.wound = true; p.t = s(RULES.windup); this.pending.push(p); this.say('windup', { i: p.i, trick: p.kind, x: p.x, y: p.y, way: p.way, half: p.half });
  }
  land(p) {
    const S = this.S, T = this.T, half = p.half; let ok = true;
    if (p.kind === 'pigeon') ok = !!T.pigeon(p.x, half);
    if (p.kind === 'gust') T.gust(p.way, half);
    if (p.kind === 'smoke') S.smoke = s(RULES.smoke * (half < 1 ? 0.6 : 1));
    if (p.kind === 'grease') S.item.grease = half < 1 ? (TUNE.friction + TUNE.grease) / 2 : TUNE.grease;
    if (p.kind === 'swap') { const L = ofType(half < 1 ? AWKWARD : DAFT).filter(k => k !== S.item.kind); S.item.kind = L[Math.floor(this.random() * L.length)]; S.left += s(RULES.swapExtra); }
    if (p.kind === 'shoe') { T.shoe(p.x, p.y, p.way, half).by = p.i; ok = false; }
    if (ok) { S.hitBy = p.i; S.hitWith = p.kind; } this.say('strike', { i: p.i, trick: p.kind, half, x: p.x, y: p.y, way: p.way, kind: S.item.kind });
  }

  // ---- what players do. i is who; anything that isn't allowed is ignored ----
  input(i, m) {
    const S = this.S, mine = i === S.who;
    if (m.k === 'go' && mine && S.phase === 'ready') this.go();
    else if (m.k === 'pick' && mine && S.phase === 'pick' && S.offer[m.n]) this.choose(m.n);
    else if (m.k === 'aim' && mine && S.phase === 'place') this.hold(m);
    else if (m.k === 'drop' && mine && S.phase === 'place' && !this.locked()) { this.hold(m); this.release(); }
    else if (m.k === 'shoo' && mine) this.T.shoo(m.id);
    else if (m.k === 'fan' && mine && S.smoke > 0) S.smoke = Math.max(0, S.smoke - s(Math.min(1, +m.by || 0)));
    else if (m.k === 'strike') return this.strike(i, m);
    else if (m.k === 'pass' && i === this.striker) { this.say('shrug', { i }); this.openNext(); }
    else if (m.k === 'plot' && S.phase === 'plot' && mine) { if (m.kind && this.can(i, m.kind)) { S.players[i].tokens -= SABOTAGE[m.kind].cost; S.plot = { kind: m.kind, by: i, x: 0, y: 0 }; } this.pass(); }
    else if (m.k === 'next' && S.phase === 'scores') { if (S.round >= RULES.rounds) this.to('final'); else this.newRound(); }
    else return false;
    return true;
  }
  hold({ x, y, a }) { const h = this.S.item; if (![x, y, a].every(Number.isFinite)) return; h.x = Math.max(-2.4, Math.min(2.4, x)); h.y = Math.max(0.3, Math.min(this.T.top() + 4, y)); h.a = a; }
  // Drop is locked while a window is open or still to come, and while anything is still pushing the tower.
  locked() { const S = this.S; return S.lock || this.pending.length > 0 || this.T.busy(); }
  release() { const S = this.S, h = S.item, it = this.T.release(h.kind, h.x, h.y, h.a, h.grease); S.dropped = it.id; S.count++; S.smoke = 0; this.to('settle'); this.say('drop', { id: it.id, kind: h.kind }); }

  // ---- time ----
  step() {
    const S = this.S, T = this.T; S.t++;
    if (S.phase === 'ready' && this.mode !== 'pass' && S.t >= s(1.8)) this.go();
    else if (S.phase === 'pick' && S.t >= s(RULES.pick)) this.choose(0);
    else if (S.phase === 'place') this.placing();
    if (S.phase !== 'scores' && S.phase !== 'final') T.step();
    for (const e of T.events) { if (e.k === 'hit') { const th = T.things.find(q => q.id === e.a || q.id === e.b); if (th && (T.get(e.a) || T.get(e.b))) { if (!th.hit) { S.hitBy = th.by; S.hitWith = 'shoe'; } th.hit = true; } } this.events.push(e); } T.events.length = 0;
    if (['place', 'settle', 'pick', 'ready'].includes(S.phase) && T.fallen.size > 1) return this.collapse();
    if (S.phase === 'settle') { const v = T.verdict(); if (v !== 'falling') this.bank(v); }
    else if (S.phase === 'bank' && S.t >= s(2.2)) { if (S.count >= RULES.items) this.finish('van'); else if (this.mode === 'pass' && this.sabotage && this.T.items.length && TRICKS.some(k => this.can(S.who, k)) && !S.players[S.who].bot) this.to('plot'); else this.pass(); }
    else if (S.phase === 'crash' && S.t >= s(CRASH.all)) this.to('scores');
    else if (S.phase === 'van' && S.t >= s(5)) this.to('scores');
  }
  placing() {
    const S = this.S;
    if (S.smoke) S.smoke--;
    for (const p of [...this.pending]) if (--p.t <= 0) { this.pending.splice(this.pending.indexOf(p), 1); if (p.wound) this.land(p); else this.wind(p); }
    if (this.mode === 'pass') { if (S.lock && S.t >= S.until) S.lock = false; }
    else if (S.lock) { if (S.opens >= 0 && S.t >= S.opens) this.openNext(); else if (S.at >= 0 && S.t >= S.shuts) { this.say('shrug', { i: S.order[S.at] }); this.openNext(); } }
    if (S.left > 0) S.left--; if (S.left <= 0 && !this.locked()) this.release();
  }
  bank(v) {
    const S = this.S, T = this.T, p = S.players[S.who], it = T.get(S.dropped), d = ITEMS[S.item.as], r = { v, base: 0, end: 0, height: 0, pts: 0, tokens: 0, kind: S.item.as };
    if (v === 'slip') { r.pts = -Math.min(RULES.slip, p.pts); T.settle(); S.best = T.top(); }
    else { T.settle(); r.base = d.points; r.end = d.end && T.onEnd(it) ? d.points : 0; const top = T.top(); if (top > S.best + 0.02) r.height = 1; S.best = Math.max(S.best, top); r.pts = r.base + r.end + r.height; r.tokens = Math.min(d.tokens, RULES.most - p.tokens); }
    p.pts += r.pts; p.tokens += r.tokens; S.result = r; this.to('bank'); this.say('bank', { ...r, i: S.who, id: S.dropped });
  }
  pass() { const S = this.S; S.who = this.nextPlayer(); this.newTurn(); }
  collapse() {
    const S = this.S, p = S.players[S.who], by = S.hitBy; S.over = { how: 'collapse', who: S.who, by, with: by >= 0 ? S.hitWith : '', lost: p.pts, items: this.T.items.length }; p.pts = 0; if (by >= 0 && by !== S.who) S.players[by].pts += RULES.knock;
    this.pending = []; this.close('crash');
  }
  finish(how) { this.S.over = { how, who: this.S.who, by: -1, lost: 0, items: this.T.items.length }; this.close(how); }
  close(phase) { const S = this.S; for (const p of S.players) p.total += p.pts; S.smoke = 0; S.lock = false; S.at = -1; this.to(phase); this.say(phase, { ...S.over }); }
  winners() { const m = Math.max(...this.S.players.map(p => p.total)); return this.S.players.map((p, i) => i).filter(i => this.S.players[i].total === m); }

  // ---- players leaving and coming back ----
  away(i, gone) {
    const S = this.S, p = S.players[i]; if (!p || p.away === gone) return; p.away = gone; if (!gone || !this.here.length) return;
    if (i === this.striker) this.openNext(); else if (S.order?.includes(i) && S.order.indexOf(i) > S.at) S.order = S.order.filter(q => q !== i);
    if (S.phase === 'place' && S.lock && !S.order.length) { S.lock = false; }
    if (i === S.who && ['ready', 'pick', 'place'].includes(S.phase)) { this.T.birds = []; this.T.push = null; this.pass(); } else if (i === S.who && S.phase === 'plot') this.pass();
  }

  // ---- saving: always the start of the turn being played, from the last settled tower ----
  snapshot() { return { mode: this.mode, sabotage: this.sabotage, S: JSON.parse(JSON.stringify(this.S)), tower: this.T.save() }; }
  save() { return ['crash', 'van', 'scores', 'final'].includes(this.S.phase) ? { ...this.snapshot(), tower: { n: 1, items: [] }, S: { ...JSON.parse(JSON.stringify(this.S)), phase: this.S.phase === 'final' ? 'final' : 'scores', t: 0 } } : { ...this.mark, S: { ...this.mark.S, players: this.mark.S.players.map((p, i) => ({ ...p, away: this.S.players[i].away })) } }; }
  static load(d, random = Math.random) {
    const m = Object.create(Match.prototype); m.random = random; m.mode = d.mode; m.sabotage = d.sabotage; m.S = JSON.parse(JSON.stringify(d.S)); m.T = new Tower(random); m.T.load(d.tower); m.events = []; m.pending = []; m.mark = d; return m;
  }
}
