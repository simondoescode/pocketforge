// The road. It is laid down piece by piece as you drive, and it never ends. Nothing in here draws anything.
// Every STEP metres there is a sample: where the road is (p), which way it runs (f), which way is up (u) and to the right (r), and where the
// ground under it is (g). On a loop or a bridge the road leaves the ground, so p and g part company.
export const STEP = 2, HALF = 7, LANES = [-5.1, -1.7, 1.7, 5.1], LONG = 1400, LAP = LONG * 9;
export const PLACES = ['canyon', 'london', 'candy', 'tokyo', 'beach', 'city', 'alpine', 'snow', 'inferno'];
export const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Every drive has its own trip: the places, the big pieces of road and the big chases, each shuffled like a pack of cards, so you meet all of them before
// any comes round again, and never the same one twice running. Races, the lesson and the front screen have no trip: they keep the plain order above.
// `dark`: whether it sets off at night.
const PIECES = ['loop', 'span', 'twist', 'loop', 'bridge', 'span', 'loop', 'twist'], CHASES = ['truck', 'balls', 'chopper'];
function deck(cards, R) {
  const l = []; return { l, at(n) { while (l.length <= n + 2) { const p = [...cards]; for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < p.length; i++) { const last = i ? p[i - 1] : l.at(-1); if (p[i] === last) { const j = p.findIndex((c, k) => c !== last && (k > i || k < i && p[k - 1] !== last && p[k + 1] !== last)); if (j >= 0) [p[i], p[j]] = [p[j], p[i]]; } } l.push(...p); } return l[n]; } };
}
export class Trip {
  constructor(seed) { const R = k => dice(seed * 31 + k * 7919); this.places = deck(PLACES, R(1)); this.pieces = deck(PIECES, R(2)); this.chases = deck(CHASES, R(3)); this.dark = R(4)() < 0.5 ? 1 : 0; }
  // Where the road forks before place number n: what was coming anyway, and the next one after it that is not where you are now.
  fork(n) { const now = this.places.at(n - 1), a = this.places.at(n); let m = n + 1; while ([now, a].includes(this.places.at(m)) || this.places.at(m + 1) === a || m > n + 1 && (this.places.at(m - 1) === a || this.places.at(m) === this.places.at(n + 1))) m++; return { a, b: this.places.at(m), m }; }
  // The other one was picked: they change places, so nothing is missed.
  swap(n, m) { const l = this.places.l; [l[n], l[m]] = [l[m], l[n]]; }
}
let trip = null; export const travel = t => { trip = t; }, dusk = () => (trip ? trip.dark : 0);
export const placeNo = n => (trip ? trip.places.at(n) : PLACES[n % PLACES.length]), placeAt = s => placeNo(Math.floor(Math.max(0, s) / LONG));
const TAU = Math.PI * 2, soft = u => u * u * (3 - 2 * u), hump = u => 0.5 - 0.5 * Math.cos(TAU * u);
// Rises, stays, and falls again. `e` is the share of the length each slope takes.
const shelf = (u, e) => soft(Math.min(1, Math.min(u, 1 - u) / e));
const norm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const LOOP = 12;                                                      // how big a loop is: its radius

export class Road {
  constructor(seed = 1, mixed = false) {
    travel(this.trip = mixed ? new Trip(seed) : null);
    this.R = dice(seed); this.list = []; this.from = 0;                      // `from` is the number of the first sample still kept
    this.x = this.z = this.heading = 0; this.tail = null; this.sets = []; this.turn = 1; this.made = 0; this.straight(140);
  }
  get end() { return (this.from + this.list.length - 1) * STEP; }
  between(a, b) { return a + (b - a) * this.R(); }
  // One sample: k is how sharply it bends, y the ground, lift how far the road is above it, roll a twist about its own middle.
  put({ k = 0, y = 0, lift = 0, roll = 0, tag = '', gap = 0 }) {
    this.heading += k * STEP; const c = Math.cos(this.heading), s = Math.sin(this.heading); this.x += c * STEP; this.z += s * STEP;
    const lean = Math.max(-0.2, Math.min(0.2, k * 26)) + roll, right = [-s, 0, c];
    this.push({ p: [this.x, y + lift, this.z], g: [this.x, y, this.z], gr: right, up: [right[0] * Math.sin(-lean) * -1, Math.cos(lean), right[2] * Math.sin(-lean) * -1], tag, k, gap });
  }
  push(q) {
    const t = this.tail; q.i = this.made++; q.place = placeAt(q.i * STEP);
    if (t) { const b = t.before || t; t.f = norm([q.p[0] - b.p[0], q.p[1] - b.p[1], q.p[2] - b.p[2]]); const d = t.up[0] * t.f[0] + t.up[1] * t.f[1] + t.up[2] * t.f[2]; t.u = norm([t.up[0] - t.f[0] * d, t.up[1] - t.f[1] * d, t.up[2] - t.f[2] * d]); t.r = cross(t.f, t.u); delete t.before; this.list.push(t); q.before = { p: t.p }; }
    this.tail = q;
  }
  straight(len) { for (let s = 0; s < len; s += STEP) this.put({}); }
  // An ordinary stretch: a bend, a hill, or both. Bends always lead back towards the same way, so the road can't cross itself.
  bend() {
    const place = placeAt(this.made * STEP), pass = place === 'tokyo';                                   // on the mountain pass the bends are short, tight and close together
    const n = Math.round((pass ? this.between(76, 116) : this.between(90, 190)) / STEP), dir = Math.abs(this.heading) > 0.5 ? -Math.sign(this.heading) : (this.turn = -this.turn), k = dir * (pass ? this.between(0.0085, 0.013) : this.between(0.003, 0.0085)), flat = ['beach', 'city', 'london'].includes(place), a = this.R() < 0.65 ? this.between(3, flat ? 5 : pass ? 7 : 10) : 0;
    for (let i = 1; i <= n; i++) this.put({ k: k * shelf(i / n, 0.35), y: a * hump(i / n) });
  }
  loop() {
    const s0 = this.made * STEP; for (let i = 0; i < 20; i++) this.put({ tag: 'near' });
    const n = Math.round(TAU * LOOP / STEP), side = this.R() < 0.5 ? 1 : -1, c = Math.cos(this.heading), s = Math.sin(this.heading), x = this.x, z = this.z, ahead = 12, over = side * (HALF * 2 + 2.4);
    for (let i = 1; i <= n; i++) { const u = i / n, a = u * TAU, w = over * soft(u), fwd = ahead * u, X = x + c * (fwd + LOOP * Math.sin(a)) - s * w, Z = z + s * (fwd + LOOP * Math.sin(a)) + c * w; this.push({ p: [X, LOOP * (1 - Math.cos(a)), Z], g: [x + c * fwd - s * w, 0, z + s * fwd + c * w], gr: [-s, 0, c], up: [-c * Math.sin(a), Math.cos(a), -s * Math.sin(a)], tag: 'loop', k: 0 }); }
    this.x = x + c * ahead - s * over; this.z = z + s * ahead + c * over; for (let i = 0; i < 16; i++) this.put({ tag: 'near' }); this.sets.push({ kind: 'loop', s: s0 + 40, end: this.made * STEP });
  }
  // High up on legs, over a river. Some of them turn right over once: a twister.
  bridge(twist) {
    const s0 = this.made * STEP, n = twist ? 130 : 100, dir = this.R() < 0.5 ? 1 : -1; for (let i = 1; i <= n; i++) { const u = i / n, w = twist ? Math.max(0, Math.min(1, (u - 0.32) / 0.36)) : 0; this.put({ k: twist ? 0 : dir * 0.004 * shelf(u, 0.3), lift: (twist ? 17 : 12) * shelf(u, 0.27), roll: twist ? dir * TAU * soft(w) : 0, tag: twist ? 'twist' : 'bridge' }); }
    this.sets.push({ kind: twist ? 'twist' : 'bridge', s: s0, end: this.made * STEP });
  }
  // The big one: a long, level bridge over open water, with a railway beside it.
  span() { const s0 = this.made * STEP, n = 130; for (let i = 1; i <= n; i++) this.put({ lift: 9 * shelf(i / n, 0.17), tag: 'span' }); this.sets.push({ kind: 'span', s: s0, end: this.made * STEP }); }
  // London's bridge, standing open: up one leaf, over the gap in the air, and down the other. The road goes on through the gap as a line to measure from, but there is nothing on it.
  drawbridge() {
    const s0 = this.made * STEP, n = 120, L = 54, E = 67, leaf = 13; for (let i = 1; i <= n; i++) { const up = i <= L ? Math.max(0, (i - L + leaf) / leaf) : i >= E ? Math.max(0, (E + leaf - i) / leaf) : 1; this.put({ lift: 8 * shelf(i / n, 0.2) + 4.2 * up ** 1.25, tag: 'tower', gap: i >= L && i <= E ? 1 : 0 }); }
    this.sets.push({ kind: 'tower', s: s0, end: this.made * STEP, lip: s0 + (L - 1) * STEP, land: s0 + (E - 1) * STEP });
  }
  // Is s over the gap? How far across, 0 to 1, or -1.
  over(s) { const q = this.sets.find(q => q.lip && s > q.lip && s < q.land); return q ? (s - q.lip) / (q.land - q.lip) : -1; }
  // Lay road until it reaches s. Each place gets two big pieces, and there is always ordinary road over the border.
  reach(s) {
    while (this.end < s) {
      const at = this.made * STEP, within = at % LONG, no = Math.floor(at / LONG), KINDS = ['loop', 'span', 'twist', 'loop', 'bridge', 'span', 'loop', 'span', 'twist', 'loop', 'bridge', 'span'], piece = k => (this.trip ? this.trip.pieces.at(k) : KINDS[k % 12]), thames = placeAt(at) === 'london', from = thames || piece(no * 2 + 1) === 'span' ? 520 : 610, slot = within > 250 && within < 480 ? 0 : within > from && within < from + 190 ? 1 : -1, key = no * 2 + slot;
      if (slot >= 0 && !this.plain && this.done !== key) { this.done = key; const kind = thames && slot ? 'tower' : piece(key); if (kind === 'tower') { this.drawbridge(); continue; } if (kind === 'loop') this.loop(); else if (kind === 'span') this.span(); else this.bridge(kind === 'twist'); } else this.bend();
    }
  }
  // The fork has been taken: the road already laid past the border belongs to the other place now.
  take(n, m) { this.trip.swap(n, m); for (const q of [...this.list, this.tail]) if (q.i * STEP >= n * LONG) q.place = placeAt(q.i * STEP); }
  drop(s) { const n = Math.floor(s / STEP) - this.from; if (n > 60) { this.list.splice(0, n); this.from += n; this.sets = this.sets.filter(q => q.end > s); } }
  sample(i) { return this.list[Math.max(0, Math.min(this.list.length - 1, i - this.from))]; }
  tag(s) { return this.sample(Math.round(s / STEP)).tag; }
  // The road at s, blended between two samples.
  at(s, out = {}) {
    const q = Math.max(this.from, s / STEP), i = Math.floor(q), t = q - i, a = this.sample(i), b = this.sample(i + 1), mix = k => [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t, a[k][2] + (b[k][2] - a[k][2]) * t];
    out.p = mix('p'); out.f = norm(mix('f')); const u = mix('u'), d = u[0] * out.f[0] + u[1] * out.f[1] + u[2] * out.f[2]; out.u = norm([u[0] - out.f[0] * d, u[1] - out.f[1] * d, u[2] - out.f[2] * d]); out.r = cross(out.f, out.u); out.k = a.k + (b.k - a.k) * t; out.tag = a.tag; return out;
  }
}
