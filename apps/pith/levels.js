// The five places, their thirty levels, and how waves of fruit are put together.
import { random } from './rules.js';

export const PLACES = [
  { id: 'slate', name: 'Slate Studio', about: 'Soft lights and black stone. Learn the blade.', cast: ['orange', 'lemon', 'apple', 'kiwi', 'watermelon', 'strawberry'] },
  { id: 'orchard', name: 'Orchard Dawn', about: 'The wind has its own ideas.', cast: ['apple', 'peach', 'pomegranate', 'orange', 'strawberry'], wind: 1 },
  { id: 'market', name: 'Noon Market', about: 'Fruit comes from both sides.', cast: ['watermelon', 'dragonfruit', 'lime', 'grapefruit', 'pineapple', 'mango', 'lemon'], sides: 1 },
  { id: 'monsoon', name: 'Monsoon', about: 'Cut only what is ordered.', cast: ['lime', 'dragonfruit', 'kiwi', 'pomegranate', 'orange'] },
  { id: 'midnight', name: 'Midnight', about: 'One lamp, and it never keeps still.', cast: ['grapefruit', 'strawberry', 'pomegranate', 'coconut', 'pineapple', 'watermelon'], lamp: 1 },
];
// goal kinds: score, clean (halves), wheel (cut across), long (cut along), orders, or combo: size with n times.
// w: waves, hard: 0 to 1, stones: chance per wave, stars: score for two and three stars (set by sources/pith/robot.mjs)
export const LEVELS = [
  { name: 'First cut', goal: { kind: 'score', n: 200 }, w: 9, hard: 0, stones: 0, hint: 'Swipe through the fruit' },
  { name: 'Down the middle', goal: { kind: 'clean', n: 4 }, w: 11, hard: 0.06, stones: 0, hint: 'Cut through the exact middle for a clean half' },
  { name: 'All in one', goal: { combo: 3, n: 2 }, w: 11, hard: 0.12, stones: 0, hint: 'Take three fruit in one swipe' },
  { name: 'River stones', goal: { kind: 'score', n: 500 }, w: 13, hard: 0.18, stones: 0.45, hint: 'Leave the stones alone. They chip your blade' },
  { name: 'Wheels', goal: { kind: 'wheel', n: 4 }, w: 13, hard: 0.2, stones: 0.2, hint: 'Cut across the fruit, not along it, to make a wheel' },
  { name: 'Studio finale', goal: { kind: 'score', n: 900 }, w: 16, hard: 0.32, stones: 0.4 },

  { name: 'Light breeze', goal: { kind: 'score', n: 500 }, w: 12, hard: 0.18, stones: 0, wind: 0.8, hint: 'Aim where the wind is taking them' },
  { name: 'Windfall', goal: { kind: 'clean', n: 6 }, w: 13, hard: 0.24, stones: 0.15, wind: -1 },
  { name: 'Peach stones', goal: { kind: 'long', n: 5 }, w: 13, hard: 0.26, stones: 0.25, wind: 0.8, hint: 'Cut along the fruit, from stem to tip' },
  { name: 'Gusts', goal: { combo: 3, n: 3 }, w: 14, hard: 0.34, stones: 0.3, wind: -1.4 },
  { name: 'Loaded branches', goal: { kind: 'score', n: 1100 }, w: 15, hard: 0.42, stones: 0.4, wind: 1.4 },
  { name: 'Orchard finale', goal: { kind: 'clean', n: 9 }, w: 17, hard: 0.46, stones: 0.4, wind: -1.7 },

  { name: 'From the left', goal: { kind: 'score', n: 700 }, w: 13, hard: 0.26, stones: 0, sides: 0.5, hint: 'Mango stones are flat. Slice down one side for a cheek' },
  { name: 'Crossing paths', goal: { combo: 2, n: 5 }, w: 14, hard: 0.32, stones: 0.2, sides: 0.8, hint: 'Wait for them to cross, then take both' },
  { name: 'Heavy stock', goal: { kind: 'clean', n: 9 }, w: 14, hard: 0.36, stones: 0.3, sides: 0.5, cast: ['watermelon', 'coconut', 'pineapple', 'coconut'], hint: 'Coconuts need two cuts. Crack it, then open it' },
  { name: 'Small change', goal: { kind: 'score', n: 1300 }, w: 15, hard: 0.44, stones: 0.35, sides: 0.7, cast: ['lime', 'lemon', 'strawberry', 'kiwi'] },
  { name: 'Rush hour', goal: { combo: 4, n: 2 }, w: 16, hard: 0.54, stones: 0.4, sides: 0.7 },
  { name: 'Market finale', goal: { kind: 'score', n: 1800 }, w: 18, hard: 0.58, stones: 0.5, sides: 0.8 },

  { name: 'One order', goal: { kind: 'orders', n: 9 }, w: 14, hard: 0.2, stones: 0, want: ['lime'], hint: 'Cut only the fruit on the order. Let the rest fall' },
  { name: 'Two limes, one dragon', goal: { kind: 'orders', n: 11 }, w: 15, hard: 0.28, stones: 0.15, want: ['dragonfruit', 'lime'], swap: 4, hint: 'The order changes. Keep an eye on it' },
  { name: 'Downpour', goal: { kind: 'clean', n: 6 }, w: 16, hard: 0.36, stones: 0.2, want: ['orange', 'kiwi'], swap: 4 },
  { name: 'Look-alikes', goal: { kind: 'orders', n: 13 }, w: 17, hard: 0.42, stones: 0.25, want: ['lime', 'kiwi'], swap: 3, cast: ['lime', 'kiwi'] },
  { name: 'Storm kitchen', goal: { kind: 'score', n: 800 }, w: 18, hard: 0.5, stones: 0.3, wind: 1, want: ['pomegranate', 'orange', 'lime'], swap: 4 },
  { name: 'Monsoon finale', goal: { kind: 'orders', n: 16 }, w: 18, hard: 0.4, stones: 0.25, want: ['dragonfruit', 'kiwi', 'orange'], swap: 4 },

  { name: 'Lamp light', goal: { kind: 'score', n: 900 }, w: 14, hard: 0.3, stones: 0, lamp: 1, hint: 'Follow the lamp. Remember where they were' },
  { name: 'Glints', goal: { kind: 'wheel', n: 6 }, w: 15, hard: 0.38, stones: 0.2, lamp: 1 },
  { name: 'Night stones', goal: { kind: 'clean', n: 10 }, w: 16, hard: 0.44, stones: 0.45, lamp: 1 },
  { name: 'Crosswind', goal: { combo: 4, n: 2 }, w: 17, hard: 0.54, stones: 0.4, wind: 1.5, lamp: 1 },
  { name: 'Both sides now', goal: { kind: 'score', n: 2000 }, w: 18, hard: 0.62, stones: 0.45, sides: 0.7, lamp: 1 },
  { name: 'Last light', goal: { kind: 'score', n: 2600 }, w: 22, hard: 0.72, stones: 0.5, wind: 1, sides: 0.4, lamp: 1 },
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
const lastShot = (R, cast) => ({ last: true, gap: 3.6, items: Array.from({ length: 5 }, (_, i) => ({ f: cast[Math.floor(R() * cast.length)], x: (i - 2) * 0.41, from: (i - 2) * 0.22, up: 0.66 + (i - 2) * 0.035 * (R.tilt ||= R() < 0.5 ? 1 : -1), size: 0.72, bonus: true })) });
const time = items => Math.max(...items.map(i => i.at || 0));

export function levelPlan(l) {
  const R = random(l.i * 7919 + 17), cast = l.cast || l.place.cast, soft = cast.filter(k => k !== 'coconut'), waves = [];
  for (let i = 0; i < l.w; i++) {
    const t = i / l.w, first = i < 2, breath = i === Math.floor(l.w * 0.8), hard = first || breath ? 0 : l.hard * (0.55 + 0.75 * t);
    let items = group(R, cast, hard, first && l.i ? { sides: l.sides } : breath ? {} : l);
    if (l.goal.combo && !first && i % 2 && !breath) { const n = Math.max(l.goal.combo, items.length), y = 0.7 + R() * 0.12; items = Array.from({ length: n }, (_, j) => ({ f: soft[Math.floor(R() * soft.length)], x: (j / (n - 1) - 0.5) * (0.7 + n * 0.17), from: (j / (n - 1) - 0.5) * 0.7, up: y, size: n > 3 ? 0.85 : 1 })); }
    if (breath) items = [{ f: cast[Math.floor(R() * cast.length)], x: 0, from: 0, up: 0.74, size: 1.15 }];
    if (l.want) items.forEach((it, j) => { if (j === 0 || R() < 0.35) it.want = true; });   // the order is filled in when thrown, because it changes
    if (!first && !breath && R() < l.stones) items.push(stone(R, items));
    waves.push({ items, gap: (l.i === 0 ? 1.9 : 2.0) - l.hard * 0.75 + time(items) + (breath ? 0.8 : 0) });
  }
  waves.push(lastShot(R, l.want ? [l.want[0]] : soft));
  let i = 0;
  return { mode: 'level', level: l, goal: l.goal, want: l.want, swap: l.swap, wind: l.wind, next: r => { const w = waves[i++]; if (w && l.want) for (const it of w.items) if (it.want) it.f = r.want; return w; } };
}
// Endless: harder by a fixed curve of how many fruit have been cut, and a new place every 50.
export function endlessPlan(seed) {
  const R = random(seed); let at = 0;
  const plan = { mode: 'endless', mend: true, place: PLACES[0], next(r) {
    const n = r.cuts + r.drops, hard = 0.06 + 0.8 * (1 - Math.exp(-n / 95)), rush = 1 + Math.max(0, n - 100) / 260, k = Math.floor(n / 50) % 5;
    if (k !== at) { at = k; plan.place = PLACES[k]; plan.wind = 0; r.on('place', plan.place); }
    const p = PLACES[at]; plan.wind = p.wind ? (R() - 0.5) * 3 : at === 3 ? (R() - 0.5) * 1.6 : 0;
    const items = group(R, p.cast, hard, { sides: p.sides ? 0.6 : n > 120 ? 0.15 : 0 }); if (n >= 12 && R() < 0.2 + hard * 0.5) items.push(stone(R, items)); if (hard > 0.6 && R() < 0.25) items.push(stone(R, items));
    return { items, gap: (1.95 - hard * 0.85 + time(items)) / rush };
  } };
  return plan;
}
// Today's board: made from the date, so everyone gets the same one. The place, its idea and the fruit change daily.
export const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export function dailyPlan(day) {
  const R = random(day * 31 + 5); R(); const p = PLACES[Math.floor(R() * 5)], all = [...new Set(PLACES.flatMap(q => q.cast))], cast = [...p.cast].sort(() => R() - 0.5).slice(0, 4), soft = () => cast.filter(k => k !== 'coconut'); cast.push(all[Math.floor(R() * all.length)]);
  const o = { wind: p.wind ? (R() < 0.5 ? -1.3 : 1.3) : 0, sides: p.sides ? 0.6 : 0 }, N = 20, waves = [];
  for (let i = 0; i < N; i++) { const hard = i < 2 ? 0.05 : 0.16 + 0.44 * i / N, items = group(R, cast, hard, o); if (i > 3 && R() < 0.4) items.push(stone(R, items)); waves.push({ items, gap: 1.95 - hard * 0.8 + time(items) }); }
  waves.push(lastShot(R, soft())); let i = 0; return { mode: 'daily', day, place: p, wind: o.wind, lamp: p.lamp, next: () => waves[i++] };
}
export function sixtyPlan(seed) {
  const R = random(seed), p = PLACES[2];
  return { mode: 'sixty', clock: 60, place: p, next(r) { const hard = 0.3 + 0.5 * (1 - r.clock / 60), items = group(R, p.cast, hard, { sides: 0.35 }); if (r.clock < 50 && R() < 0.4) items.push(stone(R, items)); return { items, gap: 1.25 - hard * 0.45 + time(items) }; } };
}
export function calmPlan(seed) {
  const R = random(seed), p = PLACES[1], cast = PLACES.flatMap(q => q.cast);
  return { mode: 'calm', calm: true, lose: false, g: 0.55, place: p, next() { const items = group(R, cast, 0.25, {}); return { items, gap: 2.6 + time(items) }; } };
}
export function goalText(g) {
  if (g.combo) return g.combo === 2 ? `Two or more in one swipe, ${g.n} times` : `${g.combo} or more in one swipe, ${g.n} times`;
  return { score: `Score ${g.n}`, clean: `${g.n} clean halves`, wheel: `${g.n} wheels, cut across`, long: `${g.n} cut along, stem to tip`, orders: `${g.n} cut to order` }[g.kind];
}
