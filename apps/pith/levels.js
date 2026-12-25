// The seven places, their forty-two levels, and how waves of fruit are put together.
import { random } from './rules.js';

// big: the giant fruit that ends the place's last level
export const PLACES = [
  { id: 'slate', big: 'orange', name: 'Slate Studio', about: 'Soft lights and black stone. Learn the blade.', cast: ['orange', 'lemon', 'apple', 'kiwi', 'watermelon', 'strawberry'] },
  { id: 'orchard', big: 'apple', name: 'Orchard Dawn', about: 'The wind has its own ideas.', cast: ['apple', 'peach', 'pomegranate', 'orange', 'strawberry'], wind: 1 },
  { id: 'market', big: 'watermelon', name: 'Noon Market', about: 'Fruit comes from both sides.', cast: ['watermelon', 'dragonfruit', 'lime', 'grapefruit', 'pineapple', 'mango', 'lemon'], sides: 1 },
  { id: 'monsoon', big: 'dragonfruit', name: 'Monsoon', about: 'Cut only what is ordered.', cast: ['lime', 'dragonfruit', 'kiwi', 'pomegranate', 'orange'] },
  { id: 'midnight', big: 'grapefruit', name: 'Midnight', about: 'One lamp, and it never keeps still.', cast: ['grapefruit', 'strawberry', 'pomegranate', 'coconut', 'pineapple', 'watermelon'], lamp: 1 },
  { id: 'glasshouse', big: 'passionfruit', name: 'Glasshouse', about: 'Turn back mid-swing and cut quarters.', cast: ['avocado', 'fig', 'passionfruit', 'mango', 'kiwi', 'lime'] },
  { id: 'snow', big: 'pomegranate', name: 'First Snow', about: 'Some fruit are frozen. Crack the ice first.', cast: ['orange', 'pomegranate', 'apple', 'fig', 'passionfruit', 'lemon', 'strawberry'], ice: 0.3 },
];
// goal kinds: score, clean (halves), wheel (cut across), long (cut along), orders, quarters, thawed (frozen fruit cut), or combo: size with n times.
// w: waves, hard: 0 to 1, stones: chance per wave, ice: chance that a fruit is frozen, stars: score for two and three stars (set by sources/pith/robot.mjs)
export const LEVELS = [
  { name: 'First cut', goal: { kind: 'score', n: 1000 }, w: 16, hard: 0, stones: 0, hint: 'Swipe through the fruit' },
  { name: 'Down the middle', goal: { kind: 'clean', n: 8 }, w: 19, hard: 0.06, stones: 0, hint: 'Cut through the exact middle for a clean half' },
  { name: 'All in one', goal: { combo: 3, n: 3 }, w: 20, hard: 0.12, stones: 0, hint: 'Take three fruit in one swipe' },
  { name: 'River stones', goal: { kind: 'score', n: 2200 }, w: 22, hard: 0.18, stones: 0.45, hint: 'Leave the stones alone. They chip your blade' },
  { name: 'Wheels', goal: { kind: 'wheel', n: 14 }, w: 23, hard: 0.2, stones: 0.2, hint: 'Swipe from mark to mark to slice a wheel' },
  { name: 'Studio finale', goal: { kind: 'score', n: 3000 }, w: 27, hard: 0.32, stones: 0.4, hint: 'Turn back without lifting to cut the halves into quarters' },

  { name: 'Light breeze', goal: { kind: 'score', n: 2000 }, w: 21, hard: 0.18, stones: 0, wind: 0.8, hint: 'Aim where the wind is taking them' },
  { name: 'Windfall', goal: { kind: 'clean', n: 11 }, w: 23, hard: 0.24, stones: 0.15, wind: -1 },
  { name: 'Peach stones', goal: { kind: 'long', n: 14 }, w: 24, hard: 0.26, stones: 0.25, wind: 0.8, hint: 'Swipe from mark to mark, stem to tip' },
  { name: 'Gusts', goal: { combo: 3, n: 7 }, w: 25, hard: 0.34, stones: 0.3, wind: -1.4 },
  { name: 'Loaded branches', goal: { kind: 'score', n: 3500 }, w: 27, hard: 0.42, stones: 0.4, wind: 1.4 },
  { name: 'Orchard finale', goal: { kind: 'clean', n: 16 }, w: 30, hard: 0.46, stones: 0.4, wind: -1.7 },

  { name: 'From the left', goal: { kind: 'score', n: 2400 }, w: 23, hard: 0.26, stones: 0, sides: 0.5, hint: 'Mango stones are flat. Slice down one side for a cheek' },
  { name: 'Crossing paths', goal: { combo: 2, n: 14 }, w: 25, hard: 0.32, stones: 0.2, sides: 0.8, hint: 'Wait for them to cross, then take both' },
  { name: 'Heavy stock', goal: { kind: 'clean', n: 15 }, w: 25, hard: 0.36, stones: 0.3, sides: 0.5, cast: ['watermelon', 'coconut', 'pineapple', 'coconut'], hint: 'Coconuts need two cuts. Crack it, then open it' },
  { name: 'Small change', goal: { kind: 'score', n: 3500 }, w: 27, hard: 0.44, stones: 0.35, sides: 0.7, cast: ['lime', 'lemon', 'strawberry', 'kiwi'], hint: 'Use as many fingers as you like. Each one cuts' },
  { name: 'Rush hour', goal: { combo: 4, n: 5 }, w: 29, hard: 0.54, stones: 0.4, sides: 0.7 },
  { name: 'Market finale', goal: { kind: 'score', n: 4200 }, w: 32, hard: 0.58, stones: 0.5, sides: 0.8 },

  { name: 'One order', goal: { kind: 'orders', n: 30 }, w: 25, hard: 0.2, stones: 0, want: ['lime'], hint: 'Cut only the fruit on the order. Let the rest fall' },
  { name: 'Two limes, one dragon', goal: { kind: 'orders', n: 32 }, w: 27, hard: 0.28, stones: 0.15, want: ['dragonfruit', 'lime'], swap: 6, hint: 'The order changes. Keep an eye on it' },
  { name: 'Downpour', goal: { kind: 'clean', n: 10 }, w: 28, hard: 0.36, stones: 0.2, want: ['orange', 'kiwi'], swap: 6 },
  { name: 'Look-alikes', goal: { kind: 'orders', n: 42 }, w: 30, hard: 0.42, stones: 0.25, want: ['lime', 'kiwi'], swap: 5, cast: ['lime', 'kiwi'] },
  { name: 'Storm kitchen', goal: { kind: 'score', n: 2600 }, w: 31, hard: 0.44, stones: 0.3, wind: 1, want: ['pomegranate', 'orange', 'lime'], swap: 6 },
  { name: 'Monsoon finale', goal: { kind: 'orders', n: 38 }, w: 32, hard: 0.36, stones: 0.1, want: ['dragonfruit', 'kiwi', 'orange'], swap: 6 },

  { name: 'Lamp light', goal: { kind: 'score', n: 2600 }, w: 25, hard: 0.3, stones: 0, lamp: 1, hint: 'Follow the lamp. Remember where they were' },
  { name: 'Glints', goal: { kind: 'wheel', n: 20 }, w: 27, hard: 0.38, stones: 0.2, lamp: 1 },
  { name: 'Night stones', goal: { kind: 'clean', n: 15 }, w: 29, hard: 0.44, stones: 0.45, lamp: 1 },
  { name: 'Crosswind', goal: { combo: 4, n: 6 }, w: 30, hard: 0.54, stones: 0.4, wind: 1.5, lamp: 1 },
  { name: 'Both sides now', goal: { kind: 'score', n: 5000 }, w: 32, hard: 0.62, stones: 0.45, sides: 0.7, lamp: 1 },
  { name: 'Last light', goal: { kind: 'score', n: 7000 }, w: 38, hard: 0.72, stones: 0.5, wind: 1, sides: 0.4, lamp: 1 },

  { name: 'Four pieces', goal: { kind: 'quarters', n: 12 }, w: 23, hard: 0.16, stones: 0, hint: 'Cut through, then turn back without lifting' },
  { name: 'Ripe avocados', goal: { kind: 'long', n: 15 }, w: 25, hard: 0.26, stones: 0.15, cast: ['avocado', 'fig', 'avocado', 'mango'], hint: 'Swipe from mark to mark to show the stone' },
  { name: 'Seed tray', goal: { kind: 'score', n: 4000 }, w: 27, hard: 0.38, stones: 0.25, cast: ['passionfruit', 'fig', 'kiwi', 'lime'] },
  { name: 'Both hands full', goal: { combo: 3, n: 9 }, w: 28, hard: 0.44, stones: 0.3, sides: 0.4, hint: 'Turning back for quarters keeps a combo going' },
  { name: 'Tight corners', goal: { kind: 'quarters', n: 24 }, w: 30, hard: 0.44, stones: 0.35 },
  { name: 'Glasshouse finale', goal: { kind: 'quarters', n: 32 }, w: 34, hard: 0.52, stones: 0.4, sides: 0.4 },

  { name: 'First frost', goal: { kind: 'thawed', n: 10 }, w: 24, hard: 0.24, stones: 0, ice: 0.7, hint: 'The first swipe breaks the ice, the next one cuts' },
  { name: 'Cold snap', goal: { kind: 'clean', n: 15 }, w: 27, hard: 0.34, stones: 0.2, ice: 0.3 },
  { name: 'Snowdrift', goal: { kind: 'score', n: 4500 }, w: 29, hard: 0.44, stones: 0.3, ice: 0.3, wind: 1.1 },
  { name: 'Black ice', goal: { kind: 'thawed', n: 18 }, w: 31, hard: 0.32, stones: 0.25, ice: 0.6, hint: 'Turn back at once and one swing does both' },
  { name: 'Whiteout', goal: { combo: 4, n: 5 }, w: 33, hard: 0.54, stones: 0.35, ice: 0.15, wind: -1.3 },
  { name: 'Midwinter', goal: { kind: 'score', n: 9000 }, w: 40, hard: 0.5, stones: 0.35, ice: 0.2, sides: 0.4 },
];
LEVELS.forEach((l, i) => { l.i = i; l.place = PLACES[Math.floor(i / 6)]; });
import { STARS } from './stars.js';
LEVELS.forEach((l, i) => { l.stars = STARS[i] || [l.goal.n * 1.5 | 0, l.goal.n * 2.5 | 0]; });

// One group of fruit. `hard` sets how many and how close together in time.
function group(R, cast, hard, o) {
  const pick = () => cast[Math.floor(R() * cast.length)], n = Math.min(7, 1 + Math.floor(R() * 1.6 + hard * 4.4)), shape = R(), side = R() < 0.5 ? -1 : 1, items = [], up = () => 0.62 + R() * 0.26;
  if (o.sides && R() < o.sides) for (let i = 0; i < Math.max(2, n); i++) { const s = i % 2 ? -side : side; items.push({ f: pick(), x: (R() - 0.5) * 0.7, from: s * 1.4, up: 0.66 + R() * 0.2, at: Math.floor(i / 2) * 0.34 }); }   // crossing pairs
  else if (n === 1) items.push({ f: pick(), x: (R() - 0.5) * 1.1, from: (R() - 0.5) * 1.2, up: up() });
  else if (shape < 0.3) { const y = 0.66 + R() * 0.16; for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : (i / (n - 1) - 0.5) * 1.5; items.push({ f: pick(), x, from: x * 0.6, up: y + (i % 2) * 0.03, at: 0 }); } }   // a row
  else if (shape < 0.55) { for (let i = 0; i < n; i++) items.push({ f: pick(), x: (i / Math.max(1, n - 1) - 0.5) * 1.4 * side, from: (R() - 0.5) * 0.5, up: 0.6 + 0.3 * i / Math.max(1, n - 1), at: 0.05 * i }); }   // a rising diagonal
  else if (shape < 0.8) { const x = (R() - 0.5) * 0.9; for (let i = 0; i < n; i++) items.push({ f: pick(), x: x + (R() - 0.5) * 0.25, from: x, up: 0.8, at: i * (0.34 - hard * 0.12) }); }   // a stream
  else for (let i = 0; i < n; i++) items.push({ f: pick(), x: (R() - 0.5) * 1.5, from: (R() - 0.5) * 1.3, up: up(), at: i * (0.3 - hard * 0.16) });   // scattered
  return items;
}
// A stone flies beside the fruit, never on top of one all the way: it peaks somewhere clear and at another moment.
function stone(R, items) { const xs = items.map(i => i.x); let x = 0, far = -1; for (let i = 0; i < 6; i++) { const c = (R() - 0.5) * 1.6, d = Math.min(...xs.map(v => Math.abs(v - c))); if (d > far) { far = d; x = c; } } return { f: 'stone', x, from: x * 0.8 + (R() - 0.5) * 0.3, up: 0.55 + R() * 0.3, at: 0.25 + R() * 0.45 }; }
// A combo set: fruit thrown together in a line one swipe can follow, with clear sky around it and never a stone.
function comboSet(R, cast, n) {
  const soft = cast.filter(k => k !== 'coconut'), one = R() < 0.3 && soft[Math.floor(R() * soft.length)], shape = R(), side = R() < 0.5 ? -1 : 1, wide = Math.min(1.7, 0.62 + n * 0.18), y = 0.7 + R() * 0.08;
  return Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1) - 0.5, it = { f: one || soft[Math.floor(R() * soft.length)], x: u * wide, from: u * wide * 0.55, up: y, size: n > 4 ? 0.8 : n > 3 ? 0.88 : 1, at: 0 };
    if (shape < 0.3) return it;                                                                   // a row
    if (shape < 0.6) return { ...it, up: y + u * 0.2 * side };                                   // a slant
    if (shape < 0.8) return { ...it, up: y + 0.05 - u * u * 0.4 };                                // an arch
    return { ...it, x: u * 0.5 * side, from: u * 0.3 * side, up: 0.66 + (u + 0.5) * 0.24, size: it.size * 0.9 };   // a ladder
  });
}
// Ice on some of the fruit. A combo set never has any, so one swipe can still take it.
function freeze(R, items, chance) { for (const it of items) if (it.f !== 'stone' && it.f !== 'coconut' && R() < chance) it.ice = true; }
const SKY = 0.75;   // how much longer the sky stays clear before and after a combo set, in seconds
const lastShot = (R, cast) => ({ last: true, gap: 3.6, items: Array.from({ length: 5 }, (_, i) => ({ f: cast[Math.floor(R() * cast.length)], x: (i - 2) * 0.41, from: (i - 2) * 0.22, up: 0.66 + (i - 2) * 0.035 * (R.tilt ||= R() < 0.5 ? 1 : -1), size: 0.72, bonus: true })) });
const time = items => Math.max(...items.map(i => i.at || 0));

export function levelPlan(l) {
  const R = random(l.i * 7919 + 17), cast = l.cast || l.place.cast, soft = cast.filter(k => k !== 'coconut'), waves = [];
  // Every third wave is a combo set, bigger as the level goes on. Halfway there is one easy fruit and an edge is mended.
  const half = Math.floor(l.w / 2), isSet = i => i > 1 && i !== half && i % 3 === 2;
  for (let i = 0; i < l.w; i++) {
    const t = i / l.w, first = i < 2, breath = i === half, hard = first || breath ? 0 : l.hard * (0.5 + 0.7 * t), set = isSet(i);
    let items;
    if (breath) items = [{ f: cast[Math.floor(R() * cast.length)], x: 0, from: 0, up: 0.74, size: 1.15 }];
    else if (set) items = comboSet(R, cast, Math.min(6, Math.max(l.goal.combo || 3, 3 + Math.floor(R() * 0.9 + l.hard * 1.6 + t * 1.3))));
    else items = group(R, cast, hard, first && l.i ? { sides: l.sides } : l);
    if (l.ice && !set && !breath && i > 0) freeze(R, items, l.ice);
    if (l.want && set) for (const it of items) it.up -= 0.1;   // below the order card
    if (l.want) items.forEach((it, j) => { if (set || j === 0 || R() < 0.35) it.want = true; });   // the order is filled in when thrown, because it changes
    if (!first && !breath && !set && R() < l.stones) items.push(stone(R, items));
    waves.push({ items, mend: breath, gap: (l.i === 0 ? 1.9 : 2.0) - l.hard * 0.75 + time(items) + (breath ? 0.8 : 0) + (set ? SKY * 0.7 : 0) + (isSet(i + 1) ? SKY : 0) });
  }
  // The last level of each place ends with its Centrepiece, the others with a last shot of five in a line.
  if (l.i % 6 === 5) { waves[waves.length - 1].gap += 0.6; waves.push({ big: l.place.big, gap: 0.2 }); } else waves.push(lastShot(R, l.want ? [l.want[0]] : soft));
  let i = 0;
  return { mode: 'level', total: waves.length, level: l, goal: l.goal, want: l.want, swap: l.swap, wind: l.wind, next: r => { const w = waves[i++]; if (w?.items && l.want) for (const it of w.items) if (it.want) it.f = r.want; return w; } };
}
// Endless: harder by a fixed curve of how many fruit have been cut, and a new place every 50.
export function endlessPlan(seed) {
  const R = random(seed); let at = 0, turn = 0;
  const plan = { mode: 'endless', mend: true, place: PLACES[0], next(r) {
    const n = r.cuts + r.drops, hard = 0.06 + 0.8 * (1 - Math.exp(-n / 95)), rush = 1 + Math.max(0, n - 100) / 260, k = Math.floor(n / 50) % PLACES.length;
    if (k !== at) { at = k; plan.place = PLACES[k]; plan.wind = 0; r.on('place', plan.place); }
    const p = PLACES[at]; plan.wind = p.wind ? (R() - 0.5) * 3 : at === 3 ? (R() - 0.5) * 1.6 : 0;
    if (++turn % 4 === 0) return { items: comboSet(R, p.cast, Math.min(6, 3 + Math.floor(R() * 1.2 + hard * 2.4))), gap: (2.45 - hard * 0.8) / rush };
    const items = group(R, p.cast, hard, { sides: p.sides ? 0.6 : n > 120 ? 0.15 : 0 }); if (p.ice) freeze(R, items, 0.2); if (n >= 12 && R() < 0.2 + hard * 0.5) items.push(stone(R, items)); if (hard > 0.6 && R() < 0.25) items.push(stone(R, items));
    return { items, gap: (1.95 - hard * 0.85 + time(items) + (turn % 4 === 3 ? SKY : 0)) / rush };
  } };
  return plan;
}
// Today's board: made from the date, so everyone gets the same one. The place, its idea and the fruit change daily.
export const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const dayBefore = day => today(new Date(Math.floor(day / 1e4), Math.floor(day / 100) % 100 - 1, day % 100 - 1));
export function dailyPlan(day) {
  const R = random(day * 31 + 5), places = day < 20261226 ? PLACES.slice(0, 5) : PLACES; R(); const p = places[Math.floor(R() * places.length)], all = [...new Set(places.flatMap(q => q.cast))], cast = [...p.cast].sort(() => R() - 0.5).slice(0, 4), soft = () => cast.filter(k => k !== 'coconut'); cast.push(all[Math.floor(R() * all.length)]);
  const o = { wind: p.wind ? (R() < 0.5 ? -1.3 : 1.3) : 0, sides: p.sides ? 0.6 : 0 }, N = 20, waves = [];
  for (let i = 0; i < N; i++) { const hard = i < 2 ? 0.05 : 0.16 + 0.44 * i / N, set = i % 4 === 3, items = set ? comboSet(R, cast, 3 + Math.floor(R() + 2 * i / N)) : group(R, cast, hard, o); if (p.ice && i > 1 && !set) freeze(R, items, 0.25); if (i > 3 && !set && R() < 0.4) items.push(stone(R, items)); waves.push({ items, gap: 1.95 - hard * 0.8 + time(items) + (set ? SKY * 0.7 : i % 4 === 2 ? SKY : 0) }); }
  waves.push(day < 20261226 ? lastShot(R, soft()) : { big: p.big, gap: 0.2 }); let i = 0; return { mode: 'daily', total: waves.length, day, place: p, wind: o.wind, lamp: p.lamp, next: () => waves[i++] };
}
// A duel: both phones build the same waves from the same seed, whatever each player does. `left` is the clock they share.
export const DUEL = 75;
export function duelPlan(seed, left) {
  const R = random(seed), p = PLACES.filter(q => !q.lamp)[Math.floor(R() * 6)], cast = [...p.cast].sort(() => R() - 0.5).slice(0, 5); let i = 0;
  return { mode: 'duel', clock: DUEL, left, place: p, wind: p.wind ? (R() < 0.5 ? -1 : 1) : 0, next() {
    const n = i++, hard = Math.min(0.62, 0.12 + n * 0.02), set = n % 3 === 2, items = set ? comboSet(R, cast, Math.min(6, 3 + Math.floor(R() * 1.4 + n / 9))) : group(R, cast, hard, { sides: p.sides ? 0.5 : 0 }); if (p.ice && !set && n) freeze(R, items, 0.25);
    return { items, gap: 1.75 - hard * 0.8 + time(items) + (set ? SKY * 0.5 : n % 3 === 1 ? SKY : 0) };
  } };
}
export function sixtyPlan(seed) {
  const R = random(seed), p = PLACES[2];
  return { mode: 'sixty', clock: 60, place: p, next(r) { const hard = 0.3 + 0.5 * (1 - r.clock / 60), items = group(R, p.cast, hard, { sides: 0.35 }); if (r.clock < 50 && R() < 0.4) items.push(stone(R, items)); return { items, gap: 1.25 - hard * 0.45 + time(items) }; } };
}
// Banquet: one giant fruit after another. Each guest says how many slices; the orders grow, the time and the patience shrink.
const FEAST = ['orange', 'watermelon', 'kiwi', 'grapefruit', 'apple', 'dragonfruit', 'lemon', 'pomegranate', 'lime', 'passionfruit', 'strawberry', 'fig'];
export function banquetPlan(seed) {
  const R = random(seed), menu = [...FEAST].sort(() => R() - 0.5), from = Math.floor(R() * PLACES.length); let i = 0;
  const plan = { mode: 'banquet', place: PLACES[from], next(r) {
    const n = i++, p = PLACES[(from + Math.floor(n / 4)) % PLACES.length]; if (p !== plan.place) { plan.place = p; r.on('place', { ...p, lamp: 0 }); }
    const most = Math.min(6, 2 + Math.floor((n + 1) / 2.5)), least = Math.min(4, 2 + Math.floor(n / 7)), order = 2 * (n < 2 ? 2 : least + Math.floor(R() * (most - least + 1)));
    return { big: menu[n % menu.length], order, time: Math.max(0.3, 4.6 - n * 0.14) + order * 0.15, need: Math.min(0.92, 0.55 + n * 0.017), gap: 0.1 };
  } };
  return plan;
}
export function calmPlan(seed) {
  const R = random(seed), p = PLACES[1], cast = PLACES.flatMap(q => q.cast);
  return { mode: 'calm', calm: true, lose: false, g: 0.55, place: p, next() { const items = group(R, cast, 0.25, {}); return { items, gap: 2.6 + time(items) }; } };
}
export function goalText(g) {
  if (g.combo) return g.combo === 2 ? `Two or more in one swipe, ${g.n} times` : `${g.combo} or more in one swipe, ${g.n} times`;
  return { score: `Score ${g.n.toLocaleString('en-GB')}`, clean: `${g.n} clean halves`, wheel: `${g.n} wheels, cut across`, long: `${g.n} cut along, stem to tip`, orders: `${g.n} cut to order`, quarters: `${g.n} cut into quarters`, thawed: `${g.n} frozen fruit cut` }[g.kind];
}
