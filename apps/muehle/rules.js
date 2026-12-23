// Board and rules for Mühle (Nine Men's Morris). No drawing in here.
// Points are numbered 0-23: ring (0 outer, 1 middle, 2 inner) * 8 + position, clockwise from a corner.
// Even positions are corners, odd positions are the middles of the sides.

const SIDE = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
export const POINTS = [];            // { ring, x, z } with x and z being -1, 0 or 1
export const NEIGHBOURS = [];        // point -> array of connected points
export const MILLS = [];             // arrays of three points
for (let r = 0; r < 3; r++) {
  for (let p = 0; p < 8; p++) {
    POINTS.push({ ring: r, x: SIDE[p][0], z: SIDE[p][1] });
    const n = [r * 8 + (p + 1) % 8, r * 8 + (p + 7) % 8];
    if (p % 2) { if (r > 0) n.push((r - 1) * 8 + p); if (r < 2) n.push((r + 1) * 8 + p); }
    NEIGHBOURS.push(n);
  }
  for (let p = 0; p < 8; p += 2) MILLS.push([r * 8 + p, r * 8 + p + 1, r * 8 + (p + 2) % 8]);
}
for (let p = 1; p < 8; p += 2) MILLS.push([p, 8 + p, 16 + p]);

export const MILL_MASKS = MILLS.map(m => m.reduce((a, p) => a | 1 << p, 0));
export const NEIGHBOUR_MASKS = NEIGHBOURS.map(n => n.reduce((a, p) => a | 1 << p, 0));
export const MILLS_AT = POINTS.map((_, p) => MILL_MASKS.filter(m => m & 1 << p));
export const ALL = (1 << 24) - 1;

export function count(b) {
  b -= b >> 1 & 0x55555555;
  b = (b & 0x33333333) + (b >> 2 & 0x33333333);
  return (b + (b >> 4) & 0x0f0f0f0f) * 0x01010101 >> 24;
}
export const inMill = (board, p) => MILLS_AT[p].some(m => (board & m) === m);

// The stones that may be taken: those outside a mill, or any if they are all in mills.
export function takeable(board) {
  let locked = 0;
  for (const m of MILL_MASKS) if ((board & m) === m) locked |= m;
  return board & ~locked || board;
}

// A state is { b: [white bitboard, black bitboard], hand: [n, n], turn }.
export const newState = () => ({ b: [0, 0], hand: [9, 9], turn: 0 });

export function phase(s, side = s.turn) {
  if (s.hand[side] > 0) return 'place';
  return count(s.b[side]) <= 3 ? 'fly' : 'move';
}

// Where a stone may go. from = -1 while placing.
export function targets(s, from) {
  const free = ALL & ~(s.b[0] | s.b[1]);
  return phase(s) === 'move' ? free & NEIGHBOUR_MASKS[from] : free;
}

// A move is { from, to, take }, with -1 where there is nothing.
export function moves(s) {
  const out = [], me = s.b[s.turn], foe = s.b[1 - s.turn];
  const add = from => {
    const t = targets(s, from), rest = from < 0 ? me : me & ~(1 << from);
    for (let to = 0; to < 24; to++) {
      if (!(t & 1 << to)) continue;
      const take = inMill(rest | 1 << to, to) ? takeable(foe) : 0;
      if (!take) out.push({ from, to, take: -1 });
      else for (let c = 0; c < 24; c++) if (take & 1 << c) out.push({ from, to, take: c });
    }
  };
  if (s.hand[s.turn] > 0) add(-1);
  else for (let p = 0; p < 24; p++) if (me & 1 << p) add(p);
  return out;
}

export function play(s, m) {
  const b = [s.b[0], s.b[1]], hand = [s.hand[0], s.hand[1]], t = s.turn;
  if (m.from < 0) hand[t]--; else b[t] &= ~(1 << m.from);
  b[t] |= 1 << m.to;
  if (m.take >= 0) b[1 - t] &= ~(1 << m.take);
  return { b, hand, turn: 1 - t };
}

export const key = s => `${s.b[0]}.${s.b[1]}.${s.hand[0]}.${s.hand[1]}.${s.turn}`;

// history is every state so far, the current one last.
// Returns null while the game is on, or { winner: 0 | 1 | -1, why }.
export function result(history) {
  const s = history[history.length - 1], t = s.turn;
  if (s.hand[t] === 0 && count(s.b[t]) < 3) return { winner: 1 - t, why: 'stones' };
  if (!moves(s).length) return { winner: 1 - t, why: 'stuck' };
  const k = key(s);
  if (history.filter(h => key(h) === k).length >= 3) return { winner: -1, why: 'repeat' };
  // 50 moves each with no placing and no stone taken
  const total = h => count(h.b[0]) + count(h.b[1]) + h.hand[0] + h.hand[1];
  const old = history[history.length - 101];
  if (old && !old.hand[0] && !old.hand[1] && total(old) === total(s)) return { winner: -1, why: 'quiet' };
  return null;
}

// The mills a side could close with its very next move, as places in MILLS.
export function chances(s, side) {
  const me = s.b[side], free = ALL & ~(s.b[0] | s.b[1]), ph = phase(s, side);
  return MILL_MASKS.map((_, i) => i).filter(i => {
    const m = MILL_MASKS[i], gap = m & free;
    if (count(me & m) !== 2 || !gap) return false;
    if (ph === 'place') return true;
    return !!(me & ~m & (ph === 'fly' ? ALL : NEIGHBOUR_MASKS[31 - Math.clz32(gap)]));
  });
}

// What changed between two states: { from, to, take }, with -1 where there is nothing.
export function between(a, b) {
  const t = a.turn, spot = m => 31 - Math.clz32(m);                  // -1 when nothing is set
  return { from: spot(a.b[t] & ~b.b[t]), to: spot(b.b[t] & ~a.b[t]), take: spot(a.b[1 - t] & ~b.b[1 - t]) };
}

// A Zwickmühle: a stone that can step out of one closed mill and straight into another.
export function hasDoubleMill(s, side) {
  if (s.hand[side] > 0) return false;
  const me = s.b[side], free = ALL & ~(s.b[0] | s.b[1]);
  for (let p = 0; p < 24; p++) {
    if (!(me & 1 << p) || !inMill(me, p)) continue;
    for (const to of NEIGHBOURS[p]) if (free & 1 << to && inMill(me & ~(1 << p) | 1 << to, to)) return true;
  }
  return false;
}
