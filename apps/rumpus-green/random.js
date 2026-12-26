// Surprise courses. Any words make one, and the same words always make the same holes, on every phone. So like holes.js
// this uses only maths.js and whole-number sums, never Math.random (except to think of new words).
// Any change to how holes are laid changes the course behind every code that people have already shared.
import { Road } from './holes.js';
import { len } from './maths.js';

export const tidy = s => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 24).trim();
export const title = s => s.replace(/(^| )(.)/g, (m, a, b) => a + b.toUpperCase());
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; }
// Hole i of the course made from these words, as a number for build().
export const FIRST = 1000, numberFor = (seed, i) => FIRST + hash(seed) * 64 + i;
const WORDS = ['jolly brave wobbly sleepy cheeky golden mighty bouncy silly sneaky fuzzy happy grumpy zippy lucky giant tiny noisy dizzy soggy spicy frosty rusty jazzy', 'otter badger penguin wombat ferret pigeon walrus hamster lobster gecko llama beaver puffin turnip pickle crumpet biscuit noodle waffle pancake teapot trumpet wizard robot'].map(s => s.split(' '));
export const newSeed = () => WORDS.map(w => w[Math.floor(Math.random() * w.length)]).join(' ') + ' ' + (1 + Math.floor(Math.random() * 99));

const NAMES = ['Twisty Crooked Windy Hidden Wild Upside-down Lost Curly Bumpy Grand Secret Wonky', [['Jetty', 'Lagoon', 'Boardwalk', 'Harbour'], ['Pudding', 'Pastry', 'Sundae', 'Crumble'], ['Glacier', 'Igloo', 'Snowdrift', 'Slope'], ['Cobweb', 'Crypt', 'Staircase', 'Corridor'], ['Crater', 'Orbit', 'Comet', 'Airlock']]];
const MOVER = [['crate', 0.9, 0.9], ['pin', 1.9, 0.5], ['penguin', 0.75, 0.6], ['ghost', 1, 0.7], ['ufo', 1, 1]], SPIN = ['carousel', 'whisk', 'candy', 'bones', 'dish'];

export function randomHole(n) {
  const i = (n - FIRST) % 64, seed = (n - FIRST - i) / 64; let s = (seed ^ Math.imul(i + 1, 0x9E3779B1)) | 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const course = Math.floor(rnd() * 5), dark = rnd() < 0.25; let H = null;
  for (let k = 0; k < 200 && !H; k++) H = lay(rnd, course, i);
  H ||= new Road(course, 'x', 3).go(6).turn(90, 1).go(8).turn(-90, 1).go(7, { w: 2.6 }).cup(0, 5);
  const adj = NAMES[0].split(' '); H.name = adj[Math.floor(rnd() * adj.length)] + ' ' + NAMES[1][course][Math.floor(rnd() * 4)]; if (dark) H.dark = true; return H;
}
function lay(rnd, course, i) {
  const r = new Road(course, '', 3), pick = l => l[Math.floor(rnd() * l.length)], sign = () => rnd() < 0.5 ? -1 : 1, moon = course === 4, holds = []; let hard = 0, high = 0, way = 0;
  const mark = (s, f0, f1) => holds.push({ p: [r.pt(-s, f0), r.pt(s, f0), r.pt(s, f1), r.pt(-s, f1)], at: r.H.floors.length });        // room that must stay free though no floor is there
  const speed = () => sign() * (0.8 + rnd() * 0.6), climb = () => { r.slope(3, 0.8); high += 0.8; }, fall = () => { r.slope(3, -0.8); high -= 0.8; };
  const kinds = {
    bumps() { const w = 2.5 + rnd() * 0.8, rows = 2 + Math.floor(rnd() * 2); r.go(2.6 + rows * 2.6, { w }); let one = rnd() < 0.5; for (let k = 0; k < rows; k++, one = !one) { const f = 2.2 + k * 2.6; one ? r.bump([0, f, 0.5]) : r.bump([-w * 0.52, f], [w * 0.52, f]); } r.gift([sign() * (w - 0.7), 1 + rows * 2.6]); hard += 0.3; },
    hill() { r.slope(2.5, 0.6).go(3).gift([sign() * 0.7, 1.5]).slope(2.5, -0.6); hard += 0.1; },
    movers() { const [look, w, d] = MOVER[course], two = look !== 'pin' && rnd() < 0.5, W = look === 'pin' ? 2.2 : 2.7, rows = 2 + Math.floor(rnd() * 2), sp = 1 + rnd() * 0.4; r.go(2 + rows * 3, { w: W }); for (let k = 0; k < rows; k++) { const f = 2 + k * 3; if (two && k % 2 === 0) r.slide(-1.3, f, w, d, 0.7, sp, k, look).slide(1.3, f, w, d, 0.7, sp, k, look); else r.slide(0, f, w, d, look === 'pin' ? 1.1 : 1.5, sp, k * 1.9, look); } r.gift([sign() * 1.6, 3.5]); hard += 0.5; },
    spinner() { const w = 2.5 + rnd() * 0.4; r.go(5.6, { w }).spin(0, 2.8, 2 + Math.floor(rnd() * 2), w - 0.8, speed(), SPIN[course]); hard += 0.4; },
    jump() { r.go(3).boost(0, 1.5, 10.5).slope(2.5, 0.8); if (moon) r.gap(4.4, -0.8); else r.gap(2.6, -0.8); mark(1.8, 0, moon ? 4.4 : 2.6); r.go(moon ? 8 : 6.5, { w: 2.8 }).gift([sign() * 1.8, 4.6]); hard += 0.3; },
    glue() { r.go(6, { w: 2 }).patch(sign() * 0.7, 2, 0.8).patch(sign() * 0.6, 4.4, 0.7); hard += 0.2; },
    narrow() { r.go(4 + rnd() * 2, { w: 0.95 }); hard += 0.2; },
    loop() { r.loop(1.35, 12); hard += 0.2; },
    round() { r.room(0).spin(0, 3.86, 3 + Math.floor(rnd() * 2), 2.7, speed() * 0.8, SPIN[course]).gift([-3.1, 3.86]); hard += 0.5; },
    steps() { if (high > 1 || (high > -0.5 && rnd() < 0.5)) { fall(); r.go(2); fall(); } else { climb(); r.go(2); climb(); } hard += 0.2; },
    helter() { climb(); r.go(1.5); climb(); r.go(1.5); climb(); r.go(5); r.helter(1.5 + Math.floor(rnd() * 2), 2.4); mark(2.2, 0, 4); high -= 2.4; r.go(6, { w: 2.4 }).bump([sign() * 1.1, 3.4]); hard += 0.2; },
    own() {
      if (course === 0) r.go(5).mill(1.9, 3 + Math.floor(rnd() * 2), speed()); else if (course === 1) { const s = sign(); r.go(4, { belt: [0, 3.2] }).go(2).go(2.8, { belt: [s * 2.2, 1] }).wall([s * 1.2, 0, s * 1.2, 2.8]); }
      else if (course === 2) r.go(7, { w: 2.6, s: 'ice' }).slide(0, 3.4, 0.75, 0.6, 1.6, 1.2, 0, 'penguin'); else if (course === 3) { r.go(3).warp(sign() * (5 + rnd() * 3), 4 + rnd() * 3, pick([-90, 0, 90])); r.go(3); }
      else { r.go(3).boost(0, 1.5, 12).slope(2.5, 0.9).gap(6.5, -0.9); mark(1.8, 0, 6.5); r.go(9, { w: 3.2 }); }
      hard += 0.4;
    }
  };
  r.go(4.5); const many = 3 + (rnd() < 0.5 ? 1 : 0) + (i > 1 && rnd() < 0.3 ? 1 : 0), list = Object.keys(kinds); let last = '';
  for (let k = 0; k < many; k++) {
    let name = k === 0 && rnd() < 0.4 ? 'own' : pick(list); if (name === last || (name === 'helter' && rnd() < 0.5)) name = 'bumps' === last ? 'movers' : 'bumps'; last = name; kinds[name](); r.go(1.6);
    if (k === many - 1 && rnd() < 0.4) break; const side = way > 80 ? -1 : way < -80 ? 1 : sign(), deg = rnd() < 0.72 ? 90 : 45; way += side * deg; r.turn(side * deg, 1).go(1.6 + rnd() * 1.5);
  }
  const w = 2.6 + rnd() * 0.4; r.go(7, { w }); if (rnd() < 0.6) r.bump([-1.4, 3], [1.4, 3]); else r.bump([0, 2.4, 0.5]); if (rnd() < 0.5) r.bump([0, 6.3, 0.36]); r.gift([sign() * (w - 0.6), 5.6]);
  const H = r.cup(pick([0, 0, 0.8, -0.8]), 4.8), all = H.way.reduce((d, q, k) => k ? d + len(q[0] - H.way[k - 1][0], q[1] - H.way[k - 1][1]) : 0, 0);
  if (all > 88 || !clear(H, holds)) return null; H.par = Math.max(3, Math.min(6, Math.floor(all / 22 + hard + 1.4))); return H;
}
// No part of the road may touch or cross another, except the pieces next to it.
function clear(H, holds) {
  const L = H.floors.map((f, k) => ({ p: f.p, k })); for (const h of holds) L.push({ p: h.p, k: h.at - 0.5 });
  let s = 0, was = null; const mid = q => [q.p.reduce((t, a) => t + a[0], 0) / q.p.length, q.p.reduce((t, a) => t + a[1], 0) / q.p.length]; L.sort((a, b) => a.k - b.k);
  for (const q of L) { const m = mid(q); if (was) s += len(m[0] - was[0], m[1] - was[1]); was = m; q.s = s; q.x0 = Math.min(...q.p.map(a => a[0])); q.x1 = Math.max(...q.p.map(a => a[0])); q.y0 = Math.min(...q.p.map(a => a[1])); q.y1 = Math.max(...q.p.map(a => a[1])); }
  const G = 1.3; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (b.k - a.k < 2.1 || b.s - a.s < 5.2 || a.x0 > b.x1 + G || b.x0 > a.x1 + G || a.y0 > b.y1 + G || b.y0 > a.y1 + G) continue; if (near(a.p, b.p, G)) return false;
  } return true;
}
// Are two flat shapes without dents closer than g? Looks for a line that keeps them apart, along each side of both.
function near(a, b, g) {
  for (const [p, q] of [[a, b], [b, a]]) for (let i = 0; i < p.length; i++) {
    const s = p[i], t = p[(i + 1) % p.length], l = len(t[0] - s[0], t[1] - s[1]); if (l < 1e-6) continue; const nx = (t[1] - s[1]) / l, ny = -(t[0] - s[0]) / l;
    if (q.every(c => (c[0] - s[0]) * nx + (c[1] - s[1]) * ny > g)) return false;
  } return true;
}
