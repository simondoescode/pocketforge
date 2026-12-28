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
// ---- Cut stones ----
// A round diamond in line art: a flat table on top, a crown of facets, and a point below. Lines at the back are fainter,
// and a corner glints as it swings to the front.
export function diamond(g, x, y, z, r, spin, lean, a, b, alpha = 1) {
  const cl = cos(lean), sl = sin(lean);
  const at = (rad, h, ang) => { const px = rad * cos(ang + spin), pz = rad * sin(ang + spin), py = h * cl - pz * sl, q = h * sl + pz * cl; return [x + px * r, y + py * r, z + q * r, q]; };
  const S = PI / 4, top = [], belt = [], tip = at(0, -0.95, 0);
  for (let i = 0; i < 8; i++) { top.push(at(0.56, 0.42, i * S)); belt.push(at(1, 0.08, (i + 0.5) * S)); }
  const edge = (p, q, w) => { const f = clamp((p[3] + q[3]) / 4 + 0.55); g.line(p, q, mix(b, a, f), w, alpha * (0.18 + 0.82 * f * f)); };
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8;
    edge(top[i], top[n], 0.034); edge(belt[i], belt[n], 0.04); edge(top[i], belt[i], 0.026); edge(top[n], belt[i], 0.026); edge(belt[i], tip, 0.03);
    const shine = clamp((belt[i][3] - 0.93) / 0.07);
    if (shine > 0) for (const [dx, dy] of [[0.3, 0], [0, 0.3]]) g.line([belt[i][0] - dx * r, belt[i][1] - dy * r, belt[i][2]], [belt[i][0] + dx * r, belt[i][1] + dy * r, belt[i][2]], C.white, 0.03, alpha * shine);
  }
}
const stones = [[-3.1, -5.2, 24, 1.15, 0.5, C.pink, C.grid], [3.3, 5.3, 26, 1.35, -0.4, C.cyan, C.grid], [-3.5, 4.5, 28, 1.2, 0.35, C.green, C.grid], [3.2, -4.6, 27, 1.4, -0.45, C.yellow, C.orange]];

// A stone seen from the front: an outer edge, a raised flat face, and facets between that each catch the light differently.
function stone(g, n, x, y, z, r, turn, col, deep = 0.32, face = 0.7) {
  const o = ring(x, y, z, r, n, turn), f = ring(x, y, z + r * deep, r * face, n, turn + PI / n);
  const lit = (p, q, s) => { const a = Math.atan2((p[1] + q[1]) / 2 - y, (p[0] + q[0]) / 2 - x); return mix(C.black, col, s + 0.2 * cos(a - 2.1)); };
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    g.strip([o[i], o[k], f[i]], lit(o[i], o[k], 0.32)); g.strip([f[i], f[k], o[k]], lit(f[i], f[k], 0.22));
    g.line(o[i], f[i], col, 0.018 + r * 0.008, 0.75); g.line(o[k], f[i], col, 0.018 + r * 0.008, 0.75);
  }
  g.fan(f, mix(C.black, col, 0.12));
  g.path(f, col, 0.025 + r * 0.01, 0.95); g.path(o, col, 0.045 + r * 0.018, 1);
  return z + r * deep;
}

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
export function drift(g, t, topOnly = false) {
  for (const [x, y, d, r, turn, a, b] of stones) if (!topOnly || y > 0) diamond(g, x, y + 0.25 * sin(t * 0.5 + d), -d, r, t * turn + d, 0.45 + 0.25 * sin(t * 0.3 + d), a, b, 0.85);
}
function gate(g, y, z, t, k = 1) {
  const rings = [0, 1, 2].map(i => ring(0, y, z - i * 1.2, 2.6 - i * 0.6, 6, PI / 6 + i * PI / 6)), shine = i => k * (0.75 + 0.25 * sin(t * 4 - i));
  rings.forEach((p, i) => {
    g.path(p, mix(C.yellow, C.white, i * 0.3), 0.07, shine(i));
    if (i) p.forEach((q, j) => { for (const m of [0, 1]) g.line(q, rings[i - 1][(j + m) % 6], C.yellow, 0.03, shine(i) * 0.6); });
  });
}

// One eye and a tilt: the whole cast is made of these. `at` is where it is looking, in scene units.
function eyeball(g, x, y, z, r, at, lid = 0) {
  const e = max(0.06, 1 - lid), dx = (at.x - x) / 16, dy = (at.y - y) / 16, k = min(1, 0.55 / max(0.001, hypot(dx, dy))) * r;
  g.fan(ring(0, 0, 0, r, 8, PI / 8).map(p => [x + p[0], y + p[1] * e, z + 0.02]), C.white);
  if (e > 0.25) g.fan(ring(0, 0, 0, r * 0.45, 6).map(p => [x + dx * k + p[0], y + (dy * k + p[1]) * e, z + 0.05]), C.black);
}
export function octagon(g, x, y, z, r, tilt, at, col, lid = 0) {
  z = stone(g, 8, x, y, z, r, PI / 8 + tilt, col);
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
  draw(g, e, pull, flash, burst = 0) {
    const slip = this.slip(e);
    for (const s of this.list) {
      const place = ([x, y]) => {
        const a = Glow.behind(x, y, s.depth, this.spot);
        if (burst) return [a[0] + s.mid[0] * burst, a[1] + s.mid[1] * burst, a[2] + burst * 3];
        if (!pull) return a;
        const b = Glow.behind(x + slip[0], y + slip[1], s.depth, e);
        return [a[0] + (b[0] - a[0]) * pull, a[1] + (b[1] - a[1]) * pull, a[2]];
      };
      // Each block of the piece is cut into four facets that meet in the middle, all flat, so the fit stays exact.
      const p = s.strip.map(place), light = k => mix(mix(C.black, s.col, k), C.white, flash * 0.7);
      for (let i = 0; i + 3 < p.length; i += 2) {
        const q = [p[i], p[i + 1], p[i + 3], p[i + 2]], m = [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4);
        q.forEach((v, j) => { const w = q[(j + 1) % 4], a = Math.atan2((v[1] + w[1]) / 2 - m[1], (v[0] + w[0]) / 2 - m[0]); g.strip([v, w, m], light(0.8 + 0.2 * cos(a - 2.1))); g.line(v, m, C.white, 0.02, 0.45); });
      }
      g.path(s.edge.map(place), mix(s.col, C.white, max(pull, flash)), 0.045 + flash * 0.05, 1);
    }
  }
}

const bend = (cy, R, r, from) => [0, 1, 2].flatMap(j => { const a = PI / 8 + (from + j) * PI / 4; return [[R * cos(a), cy + R * sin(a)], [r * cos(a), cy + r * sin(a)]]; });
const box = (l, b, r, t) => [[l, b], [l, t], [r, b], [r, t]];
const KEY = [
  [bend(1.9, 1.75, 0.95, 0), 3, C.red], [bend(1.9, 1.75, 0.95, 2), 15, C.yellow], [bend(1.9, 1.75, 0.95, 4), 7, C.cyan], [bend(1.9, 1.75, 0.95, 6), 22, C.pink],
  [box(-0.4, -1.4, 0.4, 0.28), 11, C.green], [box(-0.4, -3.6, 0.4, -1.4), 19, C.orange], [box(0.4, -2.6, 1.45, -2), 5, C.cyan], [box(0.4, -3.6, 1.1, -3), 25, C.red]];

// The impossible triangle: three bent bars. A corner is named by how far it lies from two of the three sides.
const tribar = (() => {
  const N = [PI / 2, PI / 2 + 2 * PI / 3, PI / 2 + 4 * PI / 3].map(a => [cos(a), sin(a)]), [r0, r1, r2] = [0.55, 1.2, 1.85];
  const at = (i, a, j, b) => { const p = N[i % 3], q = N[j % 3], d = p[0] * q[1] - p[1] * q[0]; return [(a * q[1] - b * p[1]) / d, (b * p[0] - a * q[0]) / d]; };
  return k => { const a = k, b = k + 1, c = k + 2; return [at(a, r2, c, r1), at(a, r1, c, r2), at(a, r2, b, r1), at(a, r1, b, r0), at(b, r1, c, r1), at(b, r0, c, r1)]; };
})();
const tri = (a, b, c) => [a, b, c, b];
const GEM = [[[[-1.1, 3], [-2, 2], [0, 3], [0, 2]], 5, C.cyan], [[[0, 3], [0, 2], [1.1, 3], [2, 2]], 19, C.pink], [tri([-2, 2], [0, -0.4], [0, 2]), 12, C.pink], [tri([2, 2], [0, -0.4], [0, 2]), 25, C.cyan]];
const ARROW = [[box(-2.3, -2.7, -1.1, -1.9), 8, C.yellow], [box(-1.1, -2.7, 0.3, -1.9), 22, C.orange], [tri([0.3, -0.9], [2.3, -2.3], [0.3, -2.3]), 14, C.yellow], [tri([0.3, -3.7], [2.3, -2.3], [0.3, -2.3]), 4, C.orange]];
const WEDGES = Array.from({ length: 8 }, (_, i) => { const p = q => PI / 8 + q * PI / 4, at = (r, q) => [r * cos(p(q)), 0.5 + r * sin(p(q))]; return [[at(2.7, i), at(1.35, i), at(2.7, i + 1), at(1.35, i + 1)], [4, 17, 9, 24, 6, 20, 12, 27][i], i % 2 ? C.orange : C.yellow]; });

// Nodding and shaking: count swings of the head up and down, and side to side.
class Gesture {
  constructor() { this.clear(); }
  clear() { this.a = [0, 1].map(() => ({ from: null, way: 0, n: [] })); }
  read(e, t) {
    [e.x, e.y].forEach((v, i) => {
      const s = this.a[i];
      if (s.from === null) s.from = v;
      if (s.way * (v - s.from) > 0) s.from = v;                                                     // still going the same way
      else if (abs(v - s.from) > 1.1) { s.way = Math.sign(v - s.from); s.from = v; s.n.push(t); }  // turned round
      s.n = s.n.filter(q => t - q < 2.2);
    });
    const [side, up] = this.a.map(s => s.n.length);
    return max(side, up) < 3 || side === up ? null : up > side ? 'yes' : 'no';
  }
}
const arrow = (g, dx, dy, size, col, w) => { const p = (a, b) => [(a * dx - b * dy) * size, (a * dy + b * dx) * size, 0]; g.path([p(-1, 0), p(1, 0)], col, w, 1, false); g.path([p(0.3, 0.7), p(1, 0), p(0.3, -0.7)], col, w, 1, false); };

// A level about lining shapes up.
const fit = (pieces, at, extra) => () => {
  const s = new Shards(pieces, at);
  return {
    robot: () => s.spot,
    update(dt, e, stuck) { const off = s.off(e), tol = soften(stuck, 0.17, 0.34); return { heat: clamp(1 - (off - tol) / 0.6), hot: off < tol }; },
    draw(g, e, t, hold, done) { extra?.(g, t, done); drift(g, t); s.draw(g, e, ease(clamp(hold * 1.2)), done ? clamp(1.4 - done * 1.2) : 0); }
  };
};

const soften = (stuck, hard, soft) => hard + (soft - hard) * clamp((stuck - 12) / 40);   // the target grows the longer it takes

export const LEVELS = [
  {
    name: 'Bits', act: ['Act 1', 'He underestimates you'], critic: true,
    say: {
      start: 'Something’s broken. Move your head about until it isn’t.',
      still: 'Your head. The thing on your neck. Move it.',
      warm: 'Ooh. Ooh! Warmer.', cold: 'No, you had it. Go back.',
      silly: 'I hope somebody is watching you do this.',
      stuck: 'Fine. Go right. And up a bit.',
      hold: 'There! Don’t breathe.', done: 'It’s a key! I knew that all along.'
    },
    make: fit(KEY, { x: 5.6, y: 2.6 })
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
        robot: () => ({ x: 0, y: -6, z: FAR }),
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
        robot: () => ({ x: 0, y: 0, z: 47 }),
        update(dt, e, stuck) {
          const need = soften(stuck, 44, 40), k = clamp((e.z - 36) / (need - 36));
          out += (k - out) * (1 - Math.exp(-dt * (k > out ? 1.6 : 9)));
          return { heat: k * k, hot: k >= 1 && out > 0.93 };
        },
        draw(g, e, t, hold, done) {
          gate(g, 0.8, -26, t, 0.4 + 0.6 * out); drift(g, t);
          const hop = done ? clamp(done * 1.1) : 0, o = ease(out), x = -2 + o * 4 - hop * 2, y = -1.4 + abs(sin(t * 5)) * 0.12 * o + sin(hop * PI) * 2 + hop * 1.8, z = -14 - hop * 11, r = 1.6 * (1 - hop * 0.6), lean = (1 - o) * 0.35;
          const front = stone(g, 3, x, y, z, r, PI / 2 + lean, C.pink, 0.3, 0.62);
          eyeball(g, x, y - r * 0.02, front, r * 0.3, done ? { x: 0, y: 8 } : e, blink(t + 1) || (1 - o) * 0.4);
          const w = [[-3.9, -3.6, -9], [-3.9, 1.4, -9], [0.1, -3.6, -9], [0.1, 1.4, -9]];
          g.strip(w, mix(C.black, C.cyan, 0.14)); g.path([w[0], w[1], w[3], w[2]], C.cyan, 0.06, 1);
          const v = [[-3.2, -2.9, -8.4], [-3.2, 0.7, -8.4], [-0.6, -2.9, -8.4], [-0.6, 0.7, -8.4]];
          [[0, 1], [1, 3], [3, 2], [2, 0]].forEach(([i, j], n) => { g.strip([w[i], w[j], v[i], v[j]], mix(C.black, C.cyan, [0.2, 0.32, 0.12, 0.08][n])); g.line(w[i], v[i], C.cyan, 0.035, 0.8); g.line(v[i], v[j], C.cyan, 0.04, 0.9); });
          g.strip(v, mix(C.black, C.cyan, 0.1)); g.line(v[0], v[3], C.cyan, 0.025, 0.5); g.line(v[1], v[2], C.cyan, 0.025, 0.5);
        }
      };
    }
  },
  {
    name: 'Yes or no', hush: true, hint: 'Nod for yes. Shake for no.',
    say: { done: '' },
    make() {
      const ASK = [
        ['Do you want to come through my gate?', 'Everybody does. No.', 'Good. Off home, then.'],
        ['Is anybody watching you do this?', 'Oh, wonderful.', 'That’s somehow worse.'],
        ['Are you enjoying yourself?', 'I’ll have to make it harder.', 'That makes two of us.'],
        ['Last one. Am I better looking than you?', 'Correct! In you go.', 'Wrong. But brave. In you go.']];
      const move = new Gesture();
      let k = 0, asked = false, wait = 0.8, nod = 0, mood = null, clock = 0;
      return {
        robot: t => asked ? { x: k % 2 ? 3 * sin(t * 5) : 0, y: k % 2 ? 0 : 3 * sin(t * 5), z: FAR } : { x: 0, y: 0, z: FAR },
        update(dt, e, stuck, talk, gone, now) {
          clock += dt; nod = max(0, nod - dt * 1.4); wait -= dt;
          if (!asked && wait < 0) { if (k === 4) return { heat: 1, hot: true, won: true }; talk(ASK[k][0], 60); asked = true; mood = null; move.clear(); }
          else if (asked && wait < -0.5) {
            const a = move.read(now, clock);
            if (a) { mood = a; talk(ASK[k][a === 'yes' ? 1 : 2]); k++; asked = false; wait = 2.6; nod = 1; }
          }
          return { heat: k / 4, hot: false, beat: nod === 1 };
        },
        draw(g, e, t, hold, done) {
          gate(g, 0.8, -24, t, 0.35 + k * 0.16); drift(g, t);
          const s = nod * sin(nod * 16), out = done ? ease(clamp(done)) : 0;
          octagon(g, (mood === 'no' ? s * 0.8 : 0) + out * 7, 0.6 + (mood === 'yes' ? s * 0.8 : 0), -7, 2.5, sin(t * 0.8) * 0.06 - out * 2, e, C.orange, blink(t) || 0.15);
          if (asked) { const b = 0.5 + 0.5 * sin(t * 3), y = -3.5; arrow(g.at(-1.3, y + 0.12 * b), 0, 1, 0.42, C.green, 0.06); arrow(g.at(-1.3, y - 0.12 * b), 0, -1, 0.42, C.green, 0.06); arrow(g.at(1.3 + 0.12 * b, y), 1, 0, 0.42, C.red, 0.06); arrow(g.at(1.3 - 0.12 * b, y), -1, 0, 0.42, C.red, 0.06); g.at(0, 0); }
        }
      };
    }
  },
  {
    name: 'Impossible', act: ['Act 2', 'He starts cheating'], critic: true,
    say: {
      start: 'Make a triangle out of that. You can’t, by the way. It’s impossible.',
      still: 'Sitting there won’t help. Nothing will.',
      warm: 'Hang on. That’s not allowed.', cold: 'Phew. As you were.',
      silly: 'You look like a pigeon.', stuck: 'All right. Left, and up. You didn’t hear it from me.',
      hold: 'No no no no.', done: 'That shape can’t exist. I’m telling somebody.'
    },
    make: fit([[tribar(0), 4, C.red], [tribar(1), 14, C.cyan], [tribar(2), 25, C.yellow]].map(([p, d, c]) => [p.map(([x, y]) => [x * 1.05, y * 1.05 + 0.4]), d, c]), { x: -5.4, y: 3.9 })
  },
  {
    name: 'Statue', critic: true, away: true,
    say: {
      start: 'That statue only walks when nobody is looking. So look away.',
      still: 'Turn your head. Right round. I’ll tell you when it’s moved.',
      stuck: 'Look at the wall. Look at the cat. Anywhere else.',
      silly: 'It can still see you looking.', hold: '', done: 'Creepy, isn’t it? It does that at night, too.'
    },
    make() {
      let p = 0, goal = 0, turned = 0, step = 0, shown = 0, lines = ['It moved! Did you see? No, you didn’t.', 'Again. Look away.', 'Nearly there. Once more.'];
      return {
        robot: t => ({ x: 0, y: 0, z: FAR, away: turned < 1.6 && t % 4 > 1.6 }),
        update(dt, e, stuck, talk, gone) {
          let beat = false;
          if (gone) {
            if (!turned) goal = min(1, p + 0.34);
            turned += dt;
            if (turned > 0.35 && p < goal) { p = min(goal, p + dt * 0.3); step += dt; if (step > 0.24) { step = 0; beat = 'step'; } if (p === goal) beat = 'ding'; }
          } else { if (turned > 0.6 && p < 1 && shown < p) { talk(lines[min(2, Math.floor(p * 3) - 1)] || lines[0]); shown = p; } turned = 0; }
          return { heat: p, hot: false, won: p >= 1 && !gone, beat };
        },
        draw(g, e, t, hold, done) {
          gate(g, 0.8, -24, t, 0.4 + p * 0.6); drift(g, t);
          const o = done ? ease(clamp(done)) : 0, x = -3.2 + p * 3.4, y = -3.4 + p * 1.6 + o * 1.2, z = -5 - p * 13 - o * 7, tip = p > 0 && p < 1 ? 0.12 * (Math.round(p * 9) % 2 ? 1 : -1) : 0;
          for (const [h, r, n] of [[0, 1.15, 4], [1.5, 0.95, 6]]) stone(g, n, x + tip * h, y + h, z, r, PI / n + tip, C.green, 0.3, 0.66);
          const f = stone(g, 8, x + tip * 2.9, y + 2.9, z, 0.85, PI / 8 + tip, C.green, 0.3, 0.7);
          eyeball(g, x + tip * 2.9, y + 2.9, f, 0.36, { x: 9, y: 9 }, 0.35);   // looking anywhere but at you
        }
      };
    }
  },
  {
    name: 'Peephole', critic: true, distance: true,
    say: {
      start: 'Nothing to see through there. Don’t put your nose against it.',
      still: 'Good. Stay well back.', warm: 'I said DON’T.', cold: 'Sensible.',
      silly: 'It’s a hole. It’s in the middle.', stuck: 'Closer. Nose on the glass. Go on, everybody’s looking.',
      hold: 'Ah. You’ve been seen.', done: 'It’s got your scent now. Run!'
    },
    make() {
      let peer = 0;
      return {
        robot: () => ({ x: 0, y: 0, z: 22 }),
        update(dt, e, stuck) { const need = soften(stuck, 25, 28), k = clamp((33.5 - e.z) / (33.5 - need)); peer += ((k > 0.8 ? 1 : 0) - peer) * (1 - Math.exp(-dt * 4)); return { heat: k * k, hot: k >= 1 && peer > 0.7 }; },
        draw(g, e, t, hold, done) {
          gate(g, 0.4, -26, t, 1); drift(g, t);
          const open = done ? ease(clamp(done * 1.2)) * 9 : 0, y = 0.4, z = -5, h = ring(0, y, z, 0.95 + open, 6), o = ring(0, y, z, 16 + open, 6), m = ring(0, y, z, 2.6 + open, 6);
          if (peer > 0.02) eyeball(g, 0, y - (1 - peer) * 3, -9, 1.5, e, blink(t));
          for (let i = 0; i < 6; i++) {
            const k = (i + 1) % 6, s = 0.16 + 0.1 * cos(i * PI / 3 - 1.6);
            g.strip([h[i], h[k], m[i], m[k]], mix(C.black, C.pink, s + 0.1)); g.strip([m[i], m[k], o[i], o[k]], mix(C.black, C.pink, s * 0.5));
            g.line(h[i], o[i], C.pink, 0.035, 0.8);
          }
          g.path(h, C.white, 0.06, 1); g.path(m, C.pink, 0.05, 1); for (const r of [4.6, 7.2]) g.path(ring(0, y, z, r + open, 6), C.pink, 0.035, 0.6);
        }
      };
    }
  },
  {
    name: 'Don’t move', hush: true, hint: 'Keep your head still for five seconds.',
    say: { done: 'You’re no fun. Off you go.' },
    make() {
      let from = null, p = -1.6, stage = 0, lunge = 0, tries = 0, rain = 0;
      const lines = [[0.05, 'Five seconds. Don’t move your head.'], [1.7, 'BOO!'], [3, 'There’s something on your face.'], [4.1, 'Is that your phone ringing?']];
      return {
        robot: () => ({ x: 0, y: 0, z: FAR }),
        update(dt, e, stuck, talk) {
          let beat = false;
          p += dt; lunge = max(0, lunge - dt * 1.3); rain = p > 2.8 ? rain + dt : 0;
          if (p < 0) { from = { ...e }; return { heat: 0, hot: false }; }
          const moved = hypot(e.x - from.x, e.y - from.y, (e.z - from.z) * 0.5), room = min(3, 1.7 + tries * 0.3);
          if (moved > room) { tries++; talk(['You moved.', 'You moved again.', 'Honestly. It’s five seconds.', 'Have you tried being a rock?'][min(3, tries - 1)]); p = -2.2; stage = 0; return { heat: 0, hot: false, beat: 'no' }; }
          if (stage < 4 && p > lines[stage][0]) { talk(lines[stage][1]); if (stage === 1) { lunge = 1; beat = 'boo'; } stage++; }
          return { heat: clamp(p / 5), hot: false, won: p >= 5, beat };
        },
        draw(g, e, t, hold, done) {
          gate(g, 0.8, -24, t, 0.35 + clamp(p / 5) * 0.65); drift(g, t);
          const out = done ? ease(clamp(done)) : 0, l = lunge > 0 ? sin(min(1, (1 - lunge) * 3) * PI / 2) * lunge : 0;
          octagon(g, out * 7 + (p > 4.1 && !done ? sin(t * 60) * 0.06 : 0), 0.6 - l * 0.3, -8 + l * 12, 2.4, sin(t * 0.8) * 0.05 - out * 2, e, C.orange, blink(t));
          if (rain && !done) for (let i = 0; i < 7; i++) { const q = (rain * 0.7 + i * 0.37) % 1; diamond(g, -3 + (i * 2.3) % 6.4, 6 - q * 13, -3 - i, 0.5, t * 4 + i, t * 3, [C.red, C.cyan, C.yellow, C.green, C.pink][i % 5], C.grid); }
          const n = 5, f = clamp(p / 5) * n;
          for (let i = 0; i < n; i++) g.path(ring((i - 2) * 0.85, -4.2, 0, 0.3, 4), i < f ? C.yellow : C.grid, i < f ? 0.08 : 0.04, 1);
        }
      };
    }
  },
  {
    name: 'Limbo', act: ['Act 3', 'He panics'], critic: true,
    say: {
      start: 'Line up the hoops. How low can you go?', still: 'They won’t come to you.', warm: '', cold: 'You’re wobbling.',
      silly: 'Mind your back.', stuck: 'Lower. Lower than that. And across.', hold: '', done: 'I heard something click. Was that you?'
    },
    make() {
      const SPOTS = [[3.2, -3.6], [-4.4, -4.8], [4.8, -5.8]]; let k = 0, got = 0, near = 0;
      const e2 = i => ({ x: SPOTS[i][0], y: SPOTS[i][1], z: FAR });
      return {
        robot: () => e2(min(k, 2)),
        update(dt, e, stuck) {
          const s = SPOTS[min(k, 2)], d = hypot(e.x - s[0], e.y - s[1]), tol = soften(stuck, 1.3, 2.4); near = clamp(1 - (d - tol) / 5);
          got = d < tol ? got + dt : 0; let beat = false;
          if (got > 0.45) { got = 0; k++; beat = 'ding'; }
          return { heat: k > 2 ? 1 : near * 0.8 + k * 0.06, hot: false, won: k > 2, beat };
        },
        draw(g, e, t, hold, done) {
          const s = e2(min(k, 2)), cols = [C.red, C.orange, C.yellow, C.green, C.cyan], open = done ? 1 + done * 2 : 1;
          drift(g, t);
          cols.forEach((c, i) => {
            const d = 2 + i * 6, m = Glow.behind(0, -0.4, d, s), r = 1.7 * (1 + d / FAR) * open, a = ring(m[0], m[1], m[2], r, 6, PI / 6 + (i % 2) * PI / 6), b = ring(m[0], m[1], m[2] - 0.6, r * 1.14, 6, PI / 6 + (i % 2) * PI / 6);
            g.path(a, mix(c, C.white, near * near * 0.6), 0.07, 1); g.path(b, c, 0.03, 0.6); a.forEach((p, j) => g.line(p, b[j], c, 0.03, 0.6));
          });
          for (let i = 0; i < 3; i++) g.path(ring((i - 1) * 0.85, 4, 0, 0.3, 4), i < k ? C.yellow : C.grid, i < k ? 0.08 : 0.04, 1);
        }
      };
    }
  },
  {
    name: 'Two at once', critic: true,
    say: {
      start: 'Two things in there, all mixed up. You’ll never find both.', still: 'I’ll wait. I’ve got nothing on.', warm: 'Mm. Warm.', cold: 'And you’ve lost it.',
      silly: 'Do you do this at work?', stuck: 'One’s on the left. The other isn’t.', hold: '', done: 'Both of them. Show-off.'
    },
    make() {
      const S = [new Shards(GEM, { x: -5.4, y: -1 }), new Shards(ARROW, { x: 5.4, y: 2.2 })], got = [0, 0], held = [0, 0];
      return {
        robot: () => S[got[0] ? 1 : 0].spot,
        update(dt, e, stuck, talk) {
          let heat = 0, beat = false;
          S.forEach((s, i) => {
            if (got[i]) { got[i] += dt; return; }
            const off = s.off(e), tol = soften(stuck, 0.17, 0.32); heat = max(heat, clamp(1 - (off - tol) / 0.5)); held[i] = off < tol ? held[i] + dt : max(0, held[i] - dt * 3);
            if (held[i] > 0.55) { got[i] = 0.01; beat = 'ding'; if (!got[1 - i]) talk('That’s one. The easy one.'); }
          });
          return { heat, hot: false, won: got[0] > 0 && got[1] > 0, beat };
        },
        draw(g, e, t, hold, done) {
          drift(g, t);
          S.forEach((s, i) => { const f = g.fade; if (got[i] && !done) g.fade = f * max(0.16, 1 - got[i]); s.draw(g, e, got[i] ? 1 : ease(clamp(held[i] * 2)), got[i] ? clamp(1 - got[i] * 1.5) : 0); g.fade = f; });
        }
      };
    }
  },
  {
    name: 'Copy me', hush: true, hint: 'Lean the way he says, quickly.',
    say: { done: 'Fine. FINE. You’re quite good at this.' },
    make() {
      const POSE = [['Left!', -1, 0], ['Duck!', 0, -1], ['Right!', 1, 0], ['Up!', 0, 1]], order = [0, 2, 1, 3, 0, 1, 2]; let k = 0, left = 6, wait = 1.8, slow = 0, show = null, started = false, lx = 0, ly = 0;
      return {
        robot: () => show ? { x: show[1] * 5, y: show[2] * 5, z: FAR } : { x: 0, y: 0, z: FAR },
        update(dt, e, stuck, talk) {
          if (!started) { started = true; talk('Do what I do. Keep up.', 1); }
          wait -= dt; lx += ((show?.[1] || 0) - lx) * (1 - Math.exp(-dt * 9)); ly += ((show?.[2] || 0) - ly) * (1 - Math.exp(-dt * 9));
          if (!show) { if (wait < 0) { if (k === order.length) return { heat: 1, hot: true, won: true }; show = POSE[order[k]]; left = max(2.2, 4.4 - k * 0.35) + slow * 0.6; talk(show[0], 9); } return { heat: k / 7, hot: false }; }
          left -= dt;
          if (e.x * show[1] + e.y * show[2] > (show[2] > 0 ? 3 : 3.6)) { k++; show = null; wait = max(0.15, 0.5 - k * 0.05); return { heat: k / 7, hot: false, beat: 'ding' }; }
          if (left < 0) { slow++; k = max(0, k - 1); show = null; wait = 1.6; talk(['Too slow. Again.', 'Were you asleep?', 'I’ll go slower. For you.'][min(2, slow - 1)]); return { heat: k / 7, hot: false, beat: 'no' }; }
          return { heat: k / 7, hot: false };
        },
        draw(g, e, t, hold, done) {
          gate(g, 0.8, -24, t, 0.35 + k * 0.09); drift(g, t);
          const out = done ? ease(clamp(done)) : 0;
          octagon(g, lx * 1.9 + out * 7, 0.9 + ly * 1.9, -7, 2.1, -lx * 0.35 - out * 2, e, C.orange, blink(t));
          if (show) arrow(g.at(0, -3.9), show[1], show[2], 0.8, left < 1 && t % 0.3 < 0.15 ? C.red : C.white, 0.13), g.at(0, 0);
          for (let i = 0; i < 7; i++) g.path(ring((i - 3) * 0.7, -5, 0, 0.22, 4), i < k ? C.yellow : C.grid, i < k ? 0.07 : 0.035, 1);
        }
      };
    }
  },
  {
    name: 'The octagon', boss: true,
    say: {
      start: 'Last one. Just look straight at me. Lovely. That’s all.', still: 'Perfect. Stay right there. For ever.',
      warm: 'Not from there! I’ve got a bad side!', cold: 'Thank you. Much better.', silly: 'Please. I’m asking nicely.',
      stuck: 'Whatever you do, don’t look at me from right over there.', hold: 'Oh no. Oh no oh no.', done: 'I was only ever bits.'
    },
    make() {
      const s = new Shards(WEDGES, { x: 0, y: 0 });
      return {
        robot: () => ({ x: -6.4, y: -2.2, z: FAR }),
        update(dt, e, stuck) { const need = soften(stuck, 6.2, 4.6), k = clamp((hypot(e.x, e.y) - 1) / (need - 1)); return { heat: k * k, hot: k >= 1 }; },
        draw(g, e, t, hold, done) {
          const b = done ? done * done * 1.5 : 0, shake = hold && !done ? sin(t * 70) * 0.08 * hold : 0, look = { x: e.x + shake * 40, y: e.y };
          if (done) gate(g, 0.8, -24, t, clamp(done)); else gate(g, 0.8, -28, t, 0.12);
          drift(g, t); s.draw(g, e, 0, 0, b);
          const m = Glow.behind(shake, 0.5, 13, s.spot), r = 1.15 * (1 + 13 / FAR), y = m[1] - b * 6;
          g.fan(ring(m[0], y, m[2] - 0.1, r * 1.25, 8, PI / 8), mix(C.black, C.orange, 0.14)); g.path(ring(m[0], y, m[2] - 0.1, r * 1.25, 8, PI / 8), C.orange, 0.05, 1);
          eyeball(g, m[0], y, m[2], r * 0.85, look, blink(t) || -0.15 * hold);
          const w = Glow.behind(0, 2.35, 2, s.spot), worry = clamp(hypot(e.x, e.y) / 6) * 0.9; g.line([w[0] - 1, w[1] + 0.25 - worry * 0.5 + b, w[2]], [w[0] + 1, w[1] - 0.25 + worry * 0.5 + b, w[2]], C.white, 0.13, 1);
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

// Whose turn it is, as a big slow stone.
export function badge(g, sides, col, t, x = 0) {
  const y = x ? 0 : Math.min(g.H / 2 - 3.6, 2.6);
  stone(g, sides, x * (1 + 4 / FAR), y, -4, 2.3, (sides % 2 ? PI / 2 : PI / sides) + sin(t * 0.7) * 0.12, col, 0.35, 0.62);
}

// The title, each letter at its own depth, so it falls apart and joins up as the view sways.
const LETTERS = { S: [[[1, 1.3], [0, 1.3], [0, 0.7], [1, 0.7], [1, 0], [0, 0]]], Q: [[[0, 0], [0, 1.3], [1, 1.3], [1, 0]], [[0.55, 0.45], [1.15, -0.2]]], U: [[[0, 1.3], [0, 0], [1, 0], [1, 1.3]]], I: [[[0.5, 0], [0.5, 1.3]]], N: [[[0, 0], [0, 1.3], [1, 0], [1, 1.3]]], T: [[[0, 1.3], [1, 1.3]], [[0.5, 1.3], [0.5, 0]]] };
export function title(g, y, x = 0) {
  const cols = [C.red, C.orange, C.yellow, C.green, C.cyan, C.pink], deep = [3, 14, 7, 20, 5, 11];
  [...'SQUINT'].forEach((c, i) => LETTERS[c].forEach((p, n) => {
    const q = p.map(([a, b]) => Glow.behind(x - 3.1 + i * 1.07 + a * 0.82, y + b * 1.1, deep[i], { x: 0, y: 0, z: FAR }));
    g.path(q, cols[i], 0.11 * (1 + deep[i] / FAR), 1, c === 'Q' && n === 0);
  }));
}
