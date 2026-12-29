// The match as seen from a phone that isn't running it. The host sends the state of the game and where everything is; this
// shows it a moment late, so the movement stays smooth, and passes what this player does back to the host.
import { Match } from './rules.js';
import { KINDS } from './items.js';

const LATE = 100;                                                         // ms behind the host, more on a slow link
// Everything that moves, as a list of numbers: time, held item, items, pigeons, shoes.
export function pack(M, at) {
  const T = M.T, h = M.S.phase === 'build' ? M.S.item : null, L = [1, at, h ? 1 : 0, h?.x ?? 0, h?.y ?? 0, h?.a ?? 0, T.items.length];
  for (const it of T.items) { const p = it.body.getPosition(); L.push(it.id, KINDS.indexOf(it.kind), p.x, p.y, it.body.getAngle(), (it.grease ? 1 : 0) + (T.fallen.has(it.id) ? 2 : 0) + (it.air ? 4 : 0)); }
  L.push(T.birds.length); for (const b of T.birds) { const p = T.get(b.on)?.body.getWorldPoint(b.at); L.push(b.id, p?.x ?? 0, p?.y ?? -9, b.t); }
  L.push(T.things.length); for (const q of T.things) { const p = q.body.getPosition(); L.push(q.id, p.x, p.y, q.body.getAngle()); } return L;
}
function unpack(L) {
  let i = 1; const f = { t: L[i++], held: L[i++] ? [L[i], L[i + 1], L[i + 2]] : null, items: new Map(), birds: [], shoes: [] }; i += 3;
  for (let n = L[i++]; n > 0; n--, i += 6) if (KINDS[L[i + 1]]) f.items.set(L[i], { id: L[i], kind: KINDS[L[i + 1]], x: L[i + 2], y: L[i + 3], a: L[i + 4], grease: L[i + 5] & 1, down: !!(L[i + 5] & 2), air: !!(L[i + 5] & 4) });
  for (let n = L[i++]; n > 0; n--, i += 4) f.birds.push([L[i], L[i + 1], L[i + 2], L[i + 3]]); for (let n = L[i++]; n > 0; n--, i += 4) f.shoes.push([L[i], L[i + 1], L[i + 2], L[i + 3]]); return f;
}
const still = M => M.T.items.every(i => i.set || !i.body.isAwake()) && !M.T.busy();

// The host's side: says what's new after each step. Reliable messages for anything that counts, quick ones for movement.
export class Caster {
  constructor(M, base, net) { this.M = M; this.base = base; this.net = net; this.tick = 0; this.quiet = 0; }
  after(events) {
    const M = this.M, S = M.S, turn = events.some(e => e.k === 'phase' && ['count', 'result', 'final'].includes(e.phase)); this.tick++; events = events.filter(e => e.k !== 'hit' || e.force > 4);
    if (events.length || this.dirty || S.phase === 'build' && this.tick % 30 === 0) { this.dirty = false; this.net.send({ T: 'g', ...this.state(events), ...(turn ? { tower: M.T.save(), mark: M.save() } : {}) }); }
    this.quiet = still(M) && S.phase !== 'build' ? this.quiet + 1 : 0; if (this.tick % 3 === 0 && this.quiet < 40) this.net.sendFast(pack(M, this.at()));
  }
  at() { return Math.round(this.net.now() - this.base); }
  state(events = []) { return { at: this.at(), S: this.M.S, ev: events }; }
  // Everything a phone needs to join in now.
  whole(more) { return { T: 'start', base: this.base, mark: this.M.save(), tower: this.M.T.save(), ...this.state(), ...more }; }
}

export class Far extends Match {
  constructor(d, me, net) {
    super({ players: d.S.players, mode: 'live', sabotage: d.mark.sabotage }); this.net = net; this.me = me; this.far = true; this.base = d.base; this.events = []; this.queue = []; this.frames = []; this.delay = LATE; this.late = 0; this.view = { birds: [], shoes: [] }; this.aimed = 0; this.fanned = 0; this.let = ''; this.apply(d);
  }
  clock() { return this.net.now() - this.base - this.delay; }
  news(d) { this.queue.push(d); }
  frame(L) { const f = unpack(L), now = this.net.now() - this.base; this.late = Math.max(this.late * 0.99, now - f.t); const F = this.frames; if (!F.length || f.t > F.at(-1).t) F.push(f); if (F.length > 90) F.shift(); }
  apply(d) {
    this.S = d.S; if (this.let === this.go) this.S.item = null; else this.let = ''; if (d.mark) this.mark = d.mark; if (d.ev) this.events.push(...d.ev);
    if (d.tower) { this.T.load(d.tower); this.view = { birds: [], shoes: [] }; this.frames = this.frames.filter(f => f.t > d.at); }
  }
  // Which thing this is, in which go. What this player just let go of doesn't come back while the host catches up.
  get go() { return `${this.S.who}-${this.S.n}`; }
  step() {
    const S = this.S; S.t++; if (S.phase === 'build') { this.charge(); if (S.left > 0) S.left--; if (S.smoke > 0) S.smoke--; }
    this.delay += (Math.max(LATE, Math.min(500, this.late + 40)) - this.delay) * 0.02; const c = this.clock(); while (this.queue.length && this.queue[0].at <= c) this.apply(this.queue.shift());
    const F = this.frames; while (F.length > 1 && F[1].t <= c) F.shift(); const A = F[0], B = F[1]; if (A && A.t <= c) this.place(A, B && B.t - A.t < 400 ? B : null, B ? (c - A.t) / (B.t - A.t) : 0);
  }
  place(A, B, u) {
    const T = this.T, mix = (a, b) => b === undefined ? a : a + (b - a) * u; T.fallen = new Set();
    for (const it of [...T.items]) if (A.items.get(it.id)?.kind !== it.kind) T.remove(it.id);
    for (const q of A.items.values()) { const n = B?.items.get(q.id), it = T.get(q.id) || T.body(q.kind, q.x, q.y, q.a, q.id), p = it.body.getPosition(), x = mix(q.x, n?.x), y = mix(q.y, n?.y), was = p.clone(); it.grease = q.grease; it.air = q.air; if (q.down) T.fallen.add(q.id); p.x = x; p.y = y; it.body.setTransform(p, mix(q.a, n?.a)); was.x = (x - was.x) * 60; was.y = (y - was.y) * 60; it.body.setLinearVelocity(was); }
    const near = (L, M) => L.map(q => { const n = M?.find(r => r[0] === q[0]); return q.map((v, i) => i ? mix(v, n?.[i]) : v); }); this.view = { birds: near(A.birds, B?.birds), shoes: near(A.shoes, B?.shoes) };
    if (A.held && this.S.item && this.S.phase === 'build' && this.S.who !== this.me) [this.S.item.x, this.S.item.y, this.S.item.a] = A.held.map((v, i) => mix(v, B?.held?.[i]));
  }
  // What this player does goes to the host, who decides whether it counts.
  input(i, m) {
    const S = this.S, t = performance.now(); if (i !== this.me) return false;
    if (m.k === 'aim') { if (S.phase !== 'build' || !S.item || S.who !== i) return false; Object.assign(S.item, { x: m.x, y: m.y, a: m.a }); if (t - this.aimed > 45) { this.aimed = t; this.net.fastToHost([2, m.x, m.y, m.a]); } return true; }
    if (m.k === 'drop') { if (!S.item || S.who !== i) return false; this.let = this.go; this.net.toHost({ T: 'i', m: { ...m, n: S.n } }); S.item = null; return true; }
    if (m.k === 'fan') { S.smoke = Math.max(0, S.smoke - Math.round(m.by * 60)); this.fanned += m.by; if (this.fanned > 0.25) { this.net.toHost({ T: 'i', m: { k: 'fan', by: this.fanned } }); this.fanned = 0; } return true; }
    this.net.toHost({ T: 'i', m }); return true;
  }
  save() { return this.mark; }
}
