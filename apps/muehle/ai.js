// The computer player. Runs as a worker so the board keeps moving while it thinks.
// Alpha-beta search, deepening until the time is up. The three levels are the ranks of a miller's trade.
import { MILL_MASKS, NEIGHBOUR_MASKS, MILLS_AT, ALL, count, moves, play, key } from './rules.js';

export const LEVELS = {
  lehrling: { depth: 1, ms: 300, noise: 60, blunder: 0.22 },
  geselle:  { depth: 3, ms: 600, noise: 14, blunder: 0 },
  meister:  { depth: 30, ms: 1300, noise: 0, blunder: 0 },
};
const WIN = 100000;

function evaluate(s) {
  const t = s.turn, me = s.b[t], foe = s.b[1 - t], free = ALL & ~(me | foe);
  const nMe = count(me) + s.hand[t], nFoe = count(foe) + s.hand[1 - t];
  const placing = s.hand[0] + s.hand[1] > 0;
  let v = (nMe - nFoe) * 100;
  for (const m of MILL_MASKS) {
    const a = count(me & m), b = count(foe & m);
    if (a === 3) v += 22; else if (b === 3) v -= 22;
    else if (a === 2 && !b) v += openTwo(me, m, free, nMe, placing);
    else if (b === 2 && !a) v -= openTwo(foe, m, free, nFoe, placing);
  }
  v += (mobility(me, free) - mobility(foe, free)) * (placing ? 3 : 5);
  return v;
}
// Two in a line only threatens a mill if a third stone can reach the gap.
function openTwo(side, mill, free, n, placing) {
  if (placing || n <= 3) return 16;
  const gap = 31 - Math.clz32(mill & free);
  return side & ~mill & NEIGHBOUR_MASKS[gap] ? 26 : 5;
}
function mobility(side, free) {
  let n = 0;
  for (let b = side; b; b &= b - 1) n += count(NEIGHBOUR_MASKS[31 - Math.clz32(b & -b)] & free);
  return n;
}

let deadline = 0, nodes = 0, table = new Map(), seen = new Set();
const TIMEUP = {};

function search(s, depth, alpha, beta, ply) {
  if ((++nodes & 511) === 0 && performance.now() > deadline) throw TIMEUP;
  const t = s.turn;
  if (s.hand[t] === 0 && count(s.b[t]) < 3) return ply - WIN;
  const k = key(s);
  if (ply > 0 && seen.has(k)) return 0;          // going back to an old position heads for a draw
  const hit = table.get(k);
  if (hit && hit.depth >= depth && Math.abs(hit.v) < WIN - 200) {
    if (hit.kind === 0 || hit.kind === 1 && hit.v >= beta || hit.kind === 2 && hit.v <= alpha) return hit.v;
  }
  const list = moves(s);
  if (!list.length) return ply - WIN;
  if (depth <= 0) return evaluate(s);
  order(s, list, hit && hit.m);
  let best = -Infinity, bm = null;
  const a0 = alpha;
  for (const m of list) {
    const v = -search(play(s, m), depth - 1, -beta, -alpha, ply + 1);
    if (v > best) { best = v; bm = m; }
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  if (table.size < 400000) table.set(k, { depth, v: best, kind: best >= beta ? 1 : best <= a0 ? 2 : 0, m: bm });
  return best;
}

function order(s, list, first) {
  const foe = s.b[1 - s.turn];
  for (const m of list) {
    let o = m.take >= 0 ? 100 : 0;
    if (first && m.from === first.from && m.to === first.to && m.take === first.take) o += 1000;
    for (const mask of MILLS_AT[m.to]) if (count(foe & mask) === 2) o += 50;   // blocks a mill
    if (m.take >= 0) for (const mask of MILLS_AT[m.take]) o += count(foe & mask) * 3;
    m.o = o + count(NEIGHBOUR_MASKS[m.to]);
  }
  list.sort((a, b) => b.o - a.o);
}

export function choose(history, levelName, ms) {
  const level = LEVELS[levelName], s = history[history.length - 1];
  const root = moves(s);
  if (root.length === 1) return root[0];
  if (Math.random() < level.blunder) return root[Math.random() * root.length | 0];
  deadline = performance.now() + (ms || level.ms);
  table = new Map(); nodes = 0;
  seen = new Set(history.map(key));
  // shuffle first, so that equally good moves vary from game to game
  for (let i = root.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [root[i], root[j]] = [root[j], root[i]]; }
  order(s, root);
  let scored = root.map(m => ({ m, v: 0 }));
  try {
    for (let d = 1; d <= level.depth; d++) {
      const next = [];
      let alpha = -Infinity;
      for (const { m } of scored) {
        // Noisy levels need a true score for every move, so they search with the full window.
        const child = play(s, m);
        const v = seen.has(key(child)) ? 0 : -search(child, d - 1, -Infinity, level.noise ? Infinity : -alpha, 1);
        next.push({ m, v });
        if (v > alpha) alpha = v;
      }
      scored = next.sort((a, b) => b.v - a.v);
      if (Math.abs(scored[0].v) > WIN - 200) break;
    }
  } catch (e) { if (e !== TIMEUP) throw e; }
  if (level.noise) {
    for (const x of scored) x.v += (Math.random() - 0.5) * 2 * level.noise;
    scored.sort((a, b) => b.v - a.v);
  }
  return scored[0].m;
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const { id, history, level } = e.data;
    const { from, to, take } = choose(history, level);
    self.postMessage({ id, move: { from, to, take } });
  };
}
