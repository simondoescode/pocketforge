// What makes people come back: the driver's level, the parts it unlocks, and the rivals. No Three.js in here.
// Rep is earned by everything, in both ways of driving, and is never spent. Each level asks for a little more than the last.
const need = n => 300 + n * 100;
export function rank(rep) { let level = 1, left = rep; while (left >= need(level)) left -= need(level++); return { level, left, need: need(level) }; }

// `at` is the level that unlocks a part. The first of each kind is what the car came with. Everything here fits every car.
export const PARTS = {
  wheels: [{ id: '', name: 'Own', at: 0 }, { id: 'five', name: 'Silver', rim: 'five', tint: '#dfe4ea', at: 2 }, { id: 'midnight', name: 'Midnight', rim: 'star', tint: '#15171c', at: 5 }, { id: 'gold', name: 'Gold', rim: 'twin', tint: '#f0b429', at: 8 }, { id: 'chrome', name: 'Wire', rim: 'wire', tint: '#eef2f6', at: 11 }, { id: 'ice', name: 'Ice', rim: 'blade', tint: '#38d6ff', at: 15 }, { id: 'candy', name: 'Candy', rim: 'star', tint: '#ff3f97', at: 19 }, { id: 'lava', name: 'Lava', rim: 'blade', tint: '#ff5a1f', at: 23 }],
  glow: [{ id: '', name: 'Own', at: 0 }, { id: 'pink', name: 'Pink', tint: '#ff2e88', at: 3 }, { id: 'cyan', name: 'Cyan', tint: '#12d8ff', at: 6 }, { id: 'lime', name: 'Lime', tint: '#7dff2a', at: 9 }, { id: 'violet', name: 'Violet', tint: '#8a4dff', at: 13 }, { id: 'gold', name: 'Gold', tint: '#ffb21f', at: 17 }, { id: 'rainbow', name: 'Rainbow', tint: 'rainbow', at: 21 }],
  sticker: [{ id: '', name: 'None', at: 0 }, { id: 'stripes', name: 'Stripes', at: 4 }, { id: 'number', name: 'Number 7', at: 7 }, { id: 'checks', name: 'Checks', at: 10 }, { id: 'bolt', name: 'Zigzag', at: 12 }, { id: 'flames', name: 'Flames', at: 14 }, { id: 'split', name: 'Two-tone', at: 16 }],
  flame: [{ id: '', name: 'Blue', tint: '#3fb4ff', at: 0 }, { id: 'pink', name: 'Pink', tint: '#ff4fa8', at: 18 }, { id: 'green', name: 'Green', tint: '#4dff6a', at: 20 }, { id: 'rainbow', name: 'Rainbow', tint: 'rainbow', at: 22 }],
};
export const part = (kind, id) => PARTS[kind].find(p => p.id === (id || '')) || PARTS[kind][0];
export const unlocked = (from, to) => Object.values(PARTS).flat().filter(p => p.at > from && p.at <= to);

// One rival for each place. Their runs are in runs.js: real drives by the robot, made by sources/vroom-room/rivals.mjs.
export const RIVALS = {
  alpine: { name: 'Hazel', car: 'scoop', paint: '#2f8f4e', tint: '#5fe08a', says: 'Mud first, tidy up later' },
  canyon: { name: 'Dusty', car: 'blaze', paint: '#e0a020', tint: '#ffc24a', says: 'Eat my sand!' },
  docks: { name: 'Rivet', car: 'jukebox', paint: '#3d5a80', tint: '#7fb4ff', says: 'Built it myself' },
  city: { name: 'Vex', car: 'nightfall', paint: '#1b1030', tint: '#ff5fb0', says: 'You will only see my tail lights' },
  snow: { name: 'Juniper', car: 'tempest', paint: '#e8eef5', tint: '#bfe6ff', says: 'Ice is just a faster road' },
  beach: { name: 'Coral', car: 'poppy', paint: '#ff6a4d', tint: '#ff9d86', says: 'Last one there buys the ice cream' },
};
// The friendly car in easy driving.
export const BUDDY = { name: 'Crumpet', car: 'crumpet', other: 'button', tint: '#8fd4ff' };

// A run is written down as one letter per number: where the car is (x, y, z in units of 5 cm) and how it is tilted (in fiftieths of a
// radian), eight times a second. Each number says how the last step changed, so most fit in one letter.
export const RATE = 8;
const LETTERS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter(c => !'"\'\\`'.includes(c)), MID = 44, ESC = LETTERS[89], UNIT = [0.05, 0.05, 0.05, 0.02];
export function pack(rows) {
  let out = ''; const was = [0, 0, 0, 0], move = [0, 0, 0, 0];
  for (const r of rows) r.forEach((v, k) => { const n = Math.round(v / UNIT[k]), d = n - was[k], q = d - move[k]; was[k] = n; move[k] = d; if (Math.abs(q) <= MID) out += LETTERS[q + MID]; else { const u = q + 3960; out += ESC + LETTERS[Math.floor(u / 89)] + LETTERS[u % 89]; } });
  return out;
}
export function unpack(s) {
  const out = [], was = [0, 0, 0, 0], move = [0, 0, 0, 0], code = new Map(LETTERS.map((c, i) => [c, i]));
  for (let i = 0, k = 0; i < s.length; k = (k + 1) % 4) { let q; if (s[i] === ESC) { q = code.get(s[i + 1]) * 89 + code.get(s[i + 2]) - 3960; i += 3; } else q = code.get(s[i++]) - MID; move[k] += q; was[k] += move[k]; out.push(was[k] * UNIT[k]); }
  return out;
}
