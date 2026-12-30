// Deals boards from a seed, proves they can be won and measures how often a careless player gets stuck.
// The same seed and VERSION must give the same board on every phone. So this uses whole numbers only: no Math.random, no clock, no Math.sin.
export const VERSION = 2;

export function dice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  return n => next() % n;
}
export const mix = (...n) => n.reduce((h, v) => { h = Math.imul(h ^ (v | 0), 0x9E3779B1); return (h ^ (h >>> 15)) >>> 0; }, 0x5BD1E995);

// ---- moves on plain boards: caps is a list of sizes, jars a list of strings ----
const same = s => { for (let i = 1; i < s.length; i++) if (s[i] !== s[0]) return false; return true; };
export function totals(jars) { const t = {}; for (const j of jars) for (const c of j) t[c] = (t[c] || 0) + 1; return t; }

// Every pour that changes something. Tipping a one-colour jar into an empty one of the same size doesn't, and two empties of one size are the same.
export function pours(caps, jars, total) {
  const out = [];
  for (let i = 0; i < jars.length; i++) {
    const a = jars[i], c = a[a.length - 1];
    if (!c) continue;
    const pure = same(a);
    if (pure && a.length === total[c]) continue;
    let run = 1; while (run < a.length && a[a.length - 1 - run] === c) run++;
    let tried = 0;
    for (let k = 0; k < jars.length; k++) {
      const b = jars[k], room = caps[k] - b.length;
      if (k === i || room < 1) continue;
      if (b) { if (b[b.length - 1] !== c) continue; }
      else { if (tried >> caps[k] & 1 || pure && caps[k] === caps[i]) continue; tried |= 1 << caps[k]; }
      out.push([i, k, Math.min(run, room)]);
    }
  }
  return out;
}
export function after(jars, [i, k, n]) {
  const out = jars.slice(), cut = out[i].length - n;
  out[k] += out[i].slice(cut); out[i] = out[i].slice(0, cut);
  return out;
}
const key = (caps, jars) => jars.map((j, i) => caps[i] + j).sort().join();
// How many separate blocks of colour there are. A pour joins at most two, so this never overstates the pours left.
const blocks = jars => { let n = 0; for (const j of jars) for (let i = 0; i < j.length; i++) if (j[i] !== j[i - 1]) n++; return n; };

const done = (jars, total) => jars.every(j => !j || j.length === total[j[0]]);

// Looks for a way to win. It gives up after a fixed number of positions, never a time, so slow and fast phones always agree.
// Gives { path } when it can be won, { dead: true } when it can't, and {} when it ran out of positions.
export function solve(caps, jars, limit = 20000) {
  const total = totals(jars), goal = Object.keys(total).length, seen = new Set([key(caps, jars)]), piles = [];
  const add = node => { const f = node.g + 3 * (node.b - goal); (piles[f] ||= []).push(node); return f; };
  let low = add({ jars, g: 0, b: blocks(jars) }), left = limit;
  while (low < piles.length) {
    const node = piles[low]?.pop();
    if (!node) { low++; continue; }
    if (node.b === goal && done(node.jars, total)) {
      const path = [];
      for (let n = node; n.up; n = n.up) path.unshift(n.by);
      return { path, looked: limit - left };
    }
    if (!left--) return { looked: limit };
    for (const by of pours(caps, node.jars, total)) {
      const next = after(node.jars, by), k = key(caps, next);
      if (seen.has(k)) continue;
      seen.add(k);
      low = Math.min(low, add({ jars: next, g: node.g + 1, b: blocks(next), up: node, by }));
    }
  }
  return { dead: true, looked: limit - left };
}

// True when every pour left only shuffles things about: there are just a few positions to reach and none of them wins.
export const stuck = (caps, jars) => !!solve(caps, jars, 40).dead;

// Out of `games` careless goes, how many get stuck. This player pours at random, likes a match, and never pours straight back.
export function careless(caps, jars, roll, games = 200) {
  const total = totals(jars), goal = Object.keys(total).length;
  let bad = 0;
  for (let g = 0; g < games; g++) {
    let now = jars, last = null, turns = 0;
    while (true) {
      if (blocks(now) === goal && done(now, total)) break;
      const all = pours(caps, now, total).filter(m => !(last && m[0] === last[1] && m[1] === last[0]));
      if (!all.length || ++turns > 90) { bad++; break; }
      const good = all.filter(m => now[m[1]]);
      const from = good.length && roll(4) ? good : all;
      last = from[roll(from.length)];
      now = after(now, last);
    }
  }
  return bad;
}

// ---- waves ----
// band is the share of careless goes, out of 200, that may get stuck. Boards outside it are dealt again.
const WAVES = [
  { colours: 4, band: [0, 12] }, { colours: 5, band: [12, 40] }, { colours: 6, sizes: 1, band: [36, 68] }, { colours: 7, sizes: 1, band: [68, 104] },
  { colours: 7, mystery: 1, band: [84, 122] }, { colours: 8, sizes: 1, mystery: 1, band: [112, 148] }, { colours: 9, sizes: 1, mystery: 1, band: [136, 172] }
];
export function wave(n, seed = 0) {
  if (n <= WAVES.length) return WAVES[Math.max(1, n) - 1];
  const roll = dice(mix(seed, n, 77)), kind = roll(3);
  return { colours: 8 + roll(3), sizes: +(kind !== 1), mystery: +(kind !== 0), band: [150, 186] };
}
// Board n of Endless counts from 0. The last board of each wave is an easier one, from the wave before.
export const waveOf = n => Math.floor(n / 5) + 1;
export const easier = n => n % 5 === 4;

export function deal(seed, { colours, sizes, mystery }) {
  const roll = dice(seed), shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = roll(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const count = Array.from({ length: colours }, () => sizes ? 3 + roll(3) : 4);
  const units = shuffle(count.flatMap((n, c) => Array(n).fill(String.fromCharCode(97 + c))));
  // The full jars are the sizes the colours need, so there is always a home for each. The empty ones are at least four.
  const caps = shuffle(count.slice()), jars = caps.map(n => units.splice(0, n).join(''));
  for (let i = 0; i < 2; i++) { caps.push(sizes ? 4 + roll(2) : 4); jars.push(''); }
  const hidden = jars.map(j => [...j].map((c, i) => mystery && i < j.length - 1 && roll(100) < 55));
  return { caps, jars, hidden };
}
export const write = ({ caps, jars, hidden }) => jars.map((j, i) => caps[i] + [...j].map((c, k) => hidden?.[i][k] ? c.toUpperCase() : c).join('')).join();

// Deal, solve, measure, then keep or deal again. After 80 tries it keeps the closest it found.
export function make(seed, spec) {
  let best = null, near = 1e9;
  for (let t = 0; t < 80 && near; t++) {
    const b = deal(mix(seed, t, VERSION), spec), total = totals(b.jars);
    if (b.jars.some(j => j && same(j) && j.length === total[j[0]])) continue;
    if (!solve(b.caps, b.jars, 6000).path) continue;
    const bad = careless(b.caps, b.jars, dice(mix(seed, t, 9)));
    const off = Math.max(spec.band[0] - bad, bad - spec.band[1], 0);
    if (off < near) { near = off; best = { code: write(b), bad, tries: t + 1 }; }
  }
  return best;
}
export const endless = (seed, n) => { const w = waveOf(n) - easier(n); return make(mix(seed, n, 1), wave(w, seed)); };
// Everyone's board for a day, such as 20261230.
export const daily = day => make(mix(day, 2), wave(4));
