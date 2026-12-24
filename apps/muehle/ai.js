// The computer player. Runs as a worker so the board keeps moving while it thinks.
// Alpha-beta search, deepening until the time is up. The four levels are the ranks of a miller's trade.
// Inside the search a position is only numbers, seen from the side to move: its stones, the other side's, and what each has in hand.
import { MILL_MASKS, NEIGHBOUR_MASKS, MILLS_AT, ALL, count, moves, play } from './rules.js';

export const LEVELS = {
  lehrling: { depth: 1, ms: 300, noise: 60, blunder: 0.22 },
  geselle: { depth: 2, ms: 400, noise: 50, blunder: 0.2 },
  altgeselle: { depth: 3, ms: 600, noise: 25, blunder: 0.1 },
  meister: { depth: 40, ms: 1400, noise: 0, blunder: 0 },
  hint: { depth: 40, ms: 700, noise: 0, blunder: 0 },
};
const WIN = 100000, SURE = WIN - 500;
const bit = b => 31 - Math.clz32(b & -b);                              // the lowest stone in a set

// How good things look for the side to move.
function evaluate(me, foe, hMe, hFoe) {
  const free = ALL & ~(me | foe), nMe = count(me) + hMe, nFoe = count(foe) + hFoe, placing = hMe + hFoe > 0;
  let v = (nMe - nFoe) * 100;
  for (let i = 0; i < 16; i++) {
    const m = MILL_MASKS[i], a = me & m, b = foe & m;
    if (a && b) continue;
    if (a) {
      const n = count(a);
      if (n === 3) v += 20; else if (n === 2) { const k = gap(me, m, free, nMe, hMe); v += k || 5; }
    } else if (b) {
      const n = count(b);
      if (n === 3) v -= 20; else if (n === 2) { const k = gap(foe, m, free, nFoe, hFoe); v -= k || 5; }
    }
  }
  return v + (mobility(me, free) - mobility(foe, free)) * (placing ? 3 : 5);
}
// Two in a line only threatens a mill if a third stone can reach the gap. One that can come from another mill is a Zwickmühle.
function gap(side, mill, free, n, hand) {
  if (hand > 0 || n <= 3) return 14;
  const reach = side & ~mill & NEIGHBOUR_MASKS[bit(mill & free)];
  if (!reach) return 0;
  for (let r = reach; r; r &= r - 1) for (const m of MILLS_AT[bit(r)]) if ((side & m) === m) return 60;
  return 20;
}
function mobility(side, free) {
  let n = 0;
  for (let b = side; b; b &= b - 1) n += count(NEIGHBOUR_MASKS[bit(b)] & free);
  return n;
}

// Moves are packed into one number: from + 1, to, take + 1, five bits each. Each depth has its own stretch of the list.
const ROOM = 640, DEEP = 64;
const list = new Int32Array(ROOM * DEEP), score = new Int32Array(ROOM * DEEP), habit = new Int32Array(1024), killer = new Int32Array(DEEP);
function generate(me, foe, hand, ply, first) {
  const free = ALL & ~(me | foe), base = ply * ROOM, flying = hand === 0 && count(me) <= 3;
  let n = base, locked = 0, open = -1;
  const from = f => {
    const rest = f < 0 ? me : me & ~(1 << f);
    for (let t = f < 0 || flying ? free : free & NEIGHBOUR_MASKS[f]; t; t &= t - 1) {
      const to = bit(t), after = rest | 1 << to, mv = f + 1 | to << 5;
      let shut = false, o = habit[mv] + count(NEIGHBOUR_MASKS[to]);
      for (const m of MILLS_AT[to]) { if ((after & m) === m) shut = true; if (count(foe & m) === 2) o += 5000; }
      if (!shut) { list[n] = mv; score[n++] = mv === first ? 1e9 : mv === killer[ply] ? o + 8000 : o; continue; }
      if (open < 0) { for (const m of MILL_MASKS) if ((foe & m) === m) locked |= m; open = foe & ~locked || foe; }
      if (!open) { list[n] = mv; score[n++] = o; }
      for (let c = open; c; c &= c - 1) {
        const p = bit(c), full = mv | p + 1 << 10; let w = o + 20000;
        for (const m of MILLS_AT[p]) w += count(foe & m) * 300;
        list[n] = full; score[n++] = full === first ? 1e9 : w;
      }
    }
  };
  if (hand > 0) from(-1); else for (let b = me; b; b &= b - 1) from(bit(b));
  return n;
}

// What has been worked out already, in a table that new results overwrite.
const SLOTS = 1 << 18, keyA = new Int32Array(SLOTS), keyB = new Int32Array(SLOTS), value = new Int32Array(SLOTS), about = new Int32Array(SLOTS);
const slot = (a, b) => { let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return (h ^ h >>> 13) & SLOTS - 1; };
let deadline = 0, nodes = 0, seen = new Set();
const TIMEUP = {}, name = (a, b) => a * 268435456 + b;

function search(me, foe, hMe, hFoe, depth, alpha, beta, ply) {
  if ((++nodes & 1023) === 0 && performance.now() > deadline) throw TIMEUP;
  if (hMe === 0 && count(me) < 3) return ply - WIN;
  const a = me | hMe << 24, b = foe | hFoe << 24;
  if (hMe + hFoe === 0 && seen.has(name(a, b))) return 0;             // going back to an old position heads for a draw
  const at = slot(a, b), known = keyA[at] === a && keyB[at] === b, note = known ? about[at] : 0;
  if (known && (note >> 2 & 63) >= depth) {
    const kind = note & 3; let v = value[at];
    if (v > SURE) v -= ply; else if (v < -SURE) v += ply;
    if (kind === 1 || kind === 2 && v >= beta || kind === 3 && v <= alpha) return v;
  }
  if (hMe === 0 && count(me) > 3 && !mobility(me, ALL & ~(me | foe))) return ply - WIN;
  if (depth <= 0 || ply >= DEEP - 1) return evaluate(me, foe, hMe, hFoe);
  const start = ply * ROOM, end = generate(me, foe, hMe, ply, note >> 8);
  let best = -Infinity, bm = 0;
  const floor = alpha;
  for (let i = start; i < end; i++) {
    let k = i;
    for (let j = i + 1; j < end; j++) if (score[j] > score[k]) k = j;  // take the most promising one left
    const mv = list[k]; list[k] = list[i]; score[k] = score[i];
    const f = (mv & 31) - 1, to = mv >> 5 & 31, c = (mv >> 10) - 1;
    const v = -search(c < 0 ? foe : foe & ~(1 << c), (f < 0 ? me : me & ~(1 << f)) | 1 << to, hFoe, f < 0 ? hMe - 1 : hMe, depth - 1, -beta, -alpha, ply + 1);
    if (v > best) { best = v; bm = mv; }
    if (v > alpha) alpha = v;
    if (alpha >= beta) { if (c < 0) { killer[ply] = mv; if (habit[mv] < 4000) habit[mv] += depth * depth; } break; }
  }
  keyA[at] = a; keyB[at] = b; value[at] = best > SURE ? best + ply : best < -SURE ? best - ply : best;
  about[at] = (best >= beta ? 2 : best <= floor ? 3 : 1) | depth << 2 | bm << 8;
  return best;
}

// Pick a move. only: { from, to } to choose just which stone to take.
export function choose(history, levelName, ms, only) {
  const level = LEVELS[levelName], s = history[history.length - 1], t = s.turn;
  const root = moves(s).filter(m => !only || m.from === only.from && m.to === only.to);
  if (root.length === 1) return root[0];
  if (Math.random() < level.blunder) return root[Math.random() * root.length | 0];
  deadline = performance.now() + (ms || level.ms); nodes = 0;
  keyA.fill(0); keyB.fill(0); about.fill(0); habit.fill(0); killer.fill(0);
  seen = new Set(history.map(h => name(h.b[h.turn] | h.hand[h.turn] << 24, h.b[1 - h.turn] | h.hand[1 - h.turn] << 24)));
  // shuffle first, so that equally good moves vary from game to game
  for (let i = root.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [root[i], root[j]] = [root[j], root[i]]; }
  let scored = root.map(m => ({ m, s: play(s, m), v: m.take >= 0 ? 1 : 0 })).sort((a, b) => b.v - a.v);
  for (let d = 1; d <= level.depth; d++) {
    const next = [];
    let alpha = -Infinity;
    try {
      for (const { m, s: c } of scored) {
        // Noisy levels need a true score for every move, so they search with the full window.
        const v = -search(c.b[1 - t], c.b[t], c.hand[1 - t], c.hand[t], d - 1, -Infinity, level.noise ? Infinity : -alpha, 1);
        next.push({ m, s: c, v });
        if (v > alpha) alpha = v;
      }
    } catch (e) {
      if (e !== TIMEUP) throw e;
      // out of time part-way: a move that has already beaten last round's favourite still counts
      if (next.length && !level.noise) { next.sort((a, b) => b.v - a.v); return next[0].m; }
      break;
    }
    scored = next.sort((a, b) => b.v - a.v);
    if (Math.abs(scored[0].v) > SURE) break;
  }
  if (level.noise) {
    for (const x of scored) x.v += (Math.random() - 0.5) * 2 * level.noise;
    scored.sort((a, b) => b.v - a.v);
  }
  return scored[0].m;
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const { id, history, level, only } = e.data;
    const { from, to, take } = choose(history, level, 0, only);
    self.postMessage({ id, move: { from, to, take } });
  };
}
