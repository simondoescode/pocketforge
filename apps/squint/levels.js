// The scenes. Each level says how close the player is to the right spot (heat, 0 to 1) and whether they are on it (hot).
import { C, Glow, mix } from './glow.js';
import { FAR } from './eye.js';

const { sin, cos, PI, min, max, abs, hypot } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = t => t * t * (3 - 2 * t);
const ring = (x, y, z, r, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + i * 2 * PI / n; return [x + r * cos(a), y + r * sin(a), z]; });

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = Array.from({ length: 110 }, () => [(rnd() - 0.5) * 60, (rnd() - 0.5) * 60, rnd() * 60, 0.3 + rnd() * 0.7]);
const rocks = [[-3.2, -5.4, 26, 1.1], [3.4, 5.6, 27, 1.2], [-3.6, 4.4, 29, 1.2], [3.3, -4.6, 28, 1.3]].map(([x, y, d, r], n) => ({
  x, y, d, turn: (n % 2 ? 1 : -1) * 0.12, p: Array.from({ length: 11 }, (_, i) => [i / 11 * 2 * PI, r * (0.65 + rnd() * 0.5)]) }));

// The violet box behind the glass. `go` is how far it has rushed past.
export function room(g, t, go, heat) {
  const w = g.W / 2, h = g.H / 2, B = 30, tint = mix(C.grid, C.white, heat * 0.35);
  for (let i = 0; i <= 6; i++) {
    const z = -i * 5 + go % 5;
    if (z > 0 || z < -B) continue;
    g.path([[-w, -h, z], [w, -h, z], [w, h, z], [-w, h, z]], tint, 0.028, 0.85 + z / B * 0.55);
  }
  const nx = max(2, Math.round(g.W / 1.85)), ny = max(2, Math.round(g.H / 2.1));
  for (let i = 0; i <= nx; i++) { const x = -w + g.W * i / nx; for (const y of [-h, h]) g.line([x, y, 0], [x, y, -B], tint, 0.024, 0.5); }
  for (let i = 1; i < ny; i++) { const y = -h + g.H * i / ny; for (const x of [-w, w]) g.line([x, y, 0], [x, y, -B], tint, 0.024, 0.5); }
  for (const s of stars) { const z = -32 - (s[2] + 600 - go * 1.5 % 60) % 60, p = [s[0], s[1], z]; g.line(p, [p[0], p[1], z + 0.01], C.white, 0.05, s[3]); }
}
export function drift(g, t) {
  for (const r of rocks) g.path(r.p.map(([a, q]) => [r.x + q * cos(a + t * r.turn), r.y + q * sin(a + t * r.turn), -r.d]), C.white, 0.03, 0.55);
}
function gate(g, y, z, t, k = 1) {
  for (let i = 0; i < 3; i++) { const r = 2.6 - i * 0.55, s = 0.75 + 0.25 * sin(t * 4 - i); g.path(ring(0, y, z - i * 1.2, r, 6, PI / 6), mix(C.yellow, C.white, i * 0.3), 0.07, k * s); }
}

// One eye and a tilt: the whole cast is made of these. `at` is where it is looking, in scene units.
function eyeball(g, x, y, z, r, at, lid = 0) {
  const e = max(0.06, 1 - lid), dx = (at.x - x) / 16, dy = (at.y - y) / 16, k = min(1, 0.55 / max(0.001, hypot(dx, dy))) * r;
  g.fan(ring(0, 0, 0, r, 8, PI / 8).map(p => [x + p[0], y + p[1] * e, z + 0.02]), C.white);
  if (e > 0.25) g.fan(ring(0, 0, 0, r * 0.45, 6).map(p => [x + dx * k + p[0], y + (dy * k + p[1]) * e, z + 0.05]), C.black);
}
export function octagon(g, x, y, z, r, tilt, at, col, lid = 0) {
  const o = ring(x, y, z, r, 8, PI / 8 + tilt);
  g.fan(o, mix(C.black, col, 0.2)); g.path(o, col, 0.05 + r * 0.02, 1); g.path(ring(x, y, z, r * 0.82, 8, PI / 8 + tilt), col, 0.025, 0.6);
  eyeball(g, x, y, z, r * 0.42, at, lid);
  // The brow does the insulting.
  const b = r * 0.5, up = r * (0.62 - lid * 0.25);
  g.line([x - b, y + up + b * 0.2, z + 0.06], [x + b, y + up - b * 0.28, z + 0.06], C.white, 0.05 + r * 0.05, 1);
}
const blink = t => (t % 3.7 < 0.12 ? 1 : 0);

// Shapes that only join up from one spot. Points are where they should show on the glass from there.
class Shards {
  constructor(list, spot) {
    this.spot = { ...spot, z: FAR };
    this.list = list.map(([strip, depth, col]) => {
      const n = strip.length, edge = [...strip.filter((_, i) => i % 2 === 0), ...strip.filter((_, i) => i % 2).reverse()];
      return { strip, edge, depth, col, mid: [0, 1].map(k => strip.reduce((s, p) => s + p[k], 0) / n) };
    });
  }
  // How far the pieces are from fitting, whatever caused it: the same picture the player sees is what gets judged.
  gaps(e) { return this.list.map(s => { const q = Glow.on(Glow.behind(...s.mid, s.depth, this.spot), e); return [q[0] - s.mid[0], q[1] - s.mid[1]]; }); }
  slip(e, d = this.gaps(e)) { return [0, 1].map(k => d.reduce((s, p) => s + p[k], 0) / d.length); }   // the whole thing moved: still fits
  off(e) {
    const d = this.gaps(e), m = this.slip(e, d);
    return Math.sqrt(d.reduce((s, p) => s + (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2, 0) / d.length);
  }
  // `pull` draws the last little gap shut as the player holds still. `flash` is the moment it locks.
  draw(g, e, pull, flash) {
    const slip = this.slip(e);
    for (const s of this.list) {
      const place = ([x, y]) => {
        const a = Glow.behind(x, y, s.depth, this.spot);
        if (!pull) return a;
        const b = Glow.behind(x + slip[0], y + slip[1], s.depth, e);
        return [a[0] + (b[0] - a[0]) * pull, a[1] + (b[1] - a[1]) * pull, a[2]];
      };
      g.strip(s.strip.map(place), mix(s.col, C.white, flash * 0.7));
      g.path(s.edge.map(place), mix(s.col, C.white, max(pull, flash)), 0.045 + flash * 0.05, 1);
    }
  }
}

const bend = (cy, R, r, from) => [0, 1, 2].flatMap(j => { const a = PI / 8 + (from + j) * PI / 4; return [[R * cos(a), cy + R * sin(a)], [r * cos(a), cy + r * sin(a)]]; });
const box = (l, b, r, t) => [[l, b], [l, t], [r, b], [r, t]];
const KEY = [
  [bend(1.9, 1.75, 0.95, 0), 3, C.red], [bend(1.9, 1.75, 0.95, 2), 15, C.yellow], [bend(1.9, 1.75, 0.95, 4), 7, C.cyan], [bend(1.9, 1.75, 0.95, 6), 22, C.pink],
  [box(-0.4, -1.4, 0.4, 0.28), 11, C.green], [box(-0.4, -3.6, 0.4, -1.4), 19, C.orange], [box(0.4, -2.6, 1.45, -2), 5, C.cyan], [box(0.4, -3.6, 1.1, -3), 25, C.red]];

const soften = (stuck, hard, soft) => hard + (soft - hard) * clamp((stuck - 12) / 40);   // the target grows the longer it takes

export const LEVELS = [
  {
    name: 'Bits', critic: true,
    say: {
      start: 'Something’s broken. Move your head about until it isn’t.',
      still: 'Your head. The thing on your neck. Move it.',
      warm: 'Ooh. Ooh! Warmer.', cold: 'No, you had it. Go back.',
      silly: 'I hope somebody is watching you do this.',
      stuck: 'Fine. Go right. And up a bit.',
      hold: 'There! Don’t breathe.', done: 'It’s a key! I knew that all along.'
    },
    make() {
      const s = new Shards(KEY, { x: 5.6, y: 2.6 });
      return {
        spot: s.spot,
        update(dt, e, stuck) { const off = s.off(e), tol = soften(stuck, 0.17, 0.34); return { heat: clamp(1 - (off - tol) / 0.6), hot: off < tol }; },
        draw(g, e, t, hold, done) { drift(g, t); s.draw(g, e, ease(clamp(hold * 1.2)), done ? clamp(1.4 - done * 1.2) : 0); }
      };
    }
  },
  {
    name: 'Rude octagon',
    say: {
      start: 'Gate’s shut. Off you go.',
      still: 'I can do this all day. I’m an octagon.',
      warm: 'What are you doing down there?', cold: 'That’s better. Up here, where I can see you.',
      silly: 'Leaning won’t help. I’ve got eight sides.',
      stuck: 'Whatever you do, don’t duck.',
      hold: 'Hey. HEY. I can’t see you!', done: 'I moved, didn’t I. Oh, that’s annoying.'
    },
    make() {
      let duck = 0;
      return {
        spot: { x: 0, y: -6, z: FAR },
        update(dt, e, stuck) {
          const need = soften(stuck, 5, 3.2), k = clamp(-e.y / need);
          duck += (k - duck) * (1 - Math.exp(-dt * 6));
          return { heat: k * k, hot: k >= 1 };
        },
        draw(g, e, t, hold, done) {
          gate(g, 0.8, -24, t, 0.35 + duck * 0.65); drift(g, t);
          const d = ease(duck), out = done ? ease(clamp(done)) : 0;
          octagon(g, out * 6, 0.9 - d * 4.6 + sin(t * 1.3) * 0.08, -7, 2.7, d * 0.5 - out * 2 + sin(t * 0.7) * 0.04, e, C.orange, blink(t) || (1 - d) * 0.35);
        }
      };
    }
  },
  {
    name: 'Shy triangle', critic: true, distance: true,
    say: {
      start: 'There’s a triangle behind there. It’s shy. Give it some room.',
      still: 'You’re crowding it. Lean back.',
      warm: 'Slowly. It’s looking at you.', cold: 'Too close! You’ve frightened it.',
      silly: 'No peeking round the side. It hates that.',
      stuck: 'Further back. Hold me at arm’s length. Most people want to.',
      hold: 'Don’t. Move.', done: 'It likes you. No idea why.'
    },
    make() {
      let out = 0;
      return {
        spot: { x: 0, y: 0, z: 47 },
        update(dt, e, stuck) {
          const need = soften(stuck, 44, 40), k = clamp((e.z - 36) / (need - 36));
          out += (k - out) * (1 - Math.exp(-dt * (k > out ? 1.6 : 9)));
          return { heat: k * k, hot: k >= 1 && out > 0.93 };
        },
        draw(g, e, t, hold, done) {
          gate(g, 0.8, -26, t, 0.4 + 0.6 * out); drift(g, t);
          const hop = done ? clamp(done * 1.1) : 0, o = ease(out), x = -2 + o * 4 - hop * 2, y = -1.4 + abs(sin(t * 5)) * 0.12 * o + sin(hop * PI) * 2 + hop * 1.8, z = -14 - hop * 11, r = 1.6 * (1 - hop * 0.6), lean = (1 - o) * 0.35;
          const p = ring(x, y, z, r, 3, PI / 2 + lean);
          g.strip(p, mix(C.black, C.pink, 0.3)); g.path(p, C.pink, 0.07, 1);
          eyeball(g, x, y - r * 0.05, z, r * 0.34, done ? { x: 0, y: 8 } : e, blink(t + 1) || (1 - o) * 0.4);
          const w = [[-3.9, -3.6, -9], [-3.9, 1.4, -9], [0.1, -3.6, -9], [0.1, 1.4, -9]];
          g.strip(w, mix(C.black, C.cyan, 0.14)); g.path([w[0], w[1], w[3], w[2]], C.cyan, 0.06, 1);
          for (let i = 1; i < 5; i++) g.line([-3.9, -3.6 + i, -8.98], [0.1, -3.6 + i, -8.98], C.cyan, 0.03, 0.5);
        }
      };
    }
  }
];

// The heckler in the corner, on levels he isn't already in.
export function critic(g, e, t, talking) {
  const x = -g.W / 2 + 1.15, y = -g.H / 2 + 1.25;
  octagon(g, x, y + (talking ? abs(sin(t * 14)) * 0.07 : 0), -1.5, 0.72, sin(t * 0.9) * 0.08, { x: e.x * 1.6, y: e.y * 1.6 }, C.orange, blink(t));
}

// The title, each letter at its own depth, so it falls apart and joins up as the view sways.
const LETTERS = { S: [[[1, 1.3], [0, 1.3], [0, 0.7], [1, 0.7], [1, 0], [0, 0]]], Q: [[[0, 0], [0, 1.3], [1, 1.3], [1, 0]], [[0.55, 0.45], [1.15, -0.2]]], U: [[[0, 1.3], [0, 0], [1, 0], [1, 1.3]]], I: [[[0.5, 0], [0.5, 1.3]]], N: [[[0, 0], [0, 1.3], [1, 0], [1, 1.3]]], T: [[[0, 1.3], [1, 1.3]], [[0.5, 1.3], [0.5, 0]]] };
export function title(g, y) {
  const cols = [C.red, C.orange, C.yellow, C.green, C.cyan, C.pink], deep = [3, 14, 7, 20, 5, 11];
  [...'SQUINT'].forEach((c, i) => LETTERS[c].forEach((p, n) => {
    const q = p.map(([a, b]) => Glow.behind(-3.1 + i * 1.07 + a * 0.82, y + b * 1.1, deep[i], { x: 0, y: 0, z: FAR }));
    g.path(q, cols[i], 0.11 * (1 + deep[i] / FAR), 1, c === 'Q' && n === 0);
  }));
}
