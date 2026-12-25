// The courses. Each hole is flat data: x runs across, y runs away from the tee, h is height.
// Kerbs are built automatically along every floor edge that doesn't meet another floor (see course.js).
import { sin, cos, PI, TAU } from './maths.js';

// A flat or sloping rectangle. h is the height at the near edge and h2 at the far edge.
const rect = (x0, y0, x1, y1, o = {}) => {
  const { h = 0, h2 = h, ...rest } = o, gy = (h2 - h) / (y1 - y0);
  return { p: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c: h - gy * y0, gx: 0, gy, ...rest };
};
// An octagon whose flat sides are a from the middle. Its sides are 0.8284 * a long.
const T8 = 0.41421356237309503;
const oct = (x, y, a, o = {}) => {
  const b = a * T8, { h = 0, ...rest } = o;
  return { p: [[x - b, y - a], [x + b, y - a], [x + a, y - b], [x + a, y + b], [x + b, y + a], [x - b, y + a], [x - a, y + b], [x - a, y - b]], c: h, gx: 0, gy: 0, ...rest };
};
// A bend, made of straight-sided pieces. Angles in half turns.
const bend = (x, y, r0, r1, a0, a1, n, o = {}) => Array.from({ length: n }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * PI, b = (a0 + (a1 - a0) * (i + 1) / n) * PI;
  return { p: [[x + r0 * cos(a), y + r0 * sin(a)], [x + r1 * cos(a), y + r1 * sin(a)], [x + r1 * cos(b), y + r1 * sin(b)], [x + r0 * cos(b), y + r0 * sin(b)]], c: 0, gx: 0, gy: 0, ...o };
});
const box = (x0, y0, x1, y1, top = 0.7, look = 'block') => ({ p: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], top, look });
const loop = (x, y0, y1, r, side = 0.55) => {
  const pts = [[x, y0, 0]], mid = (y0 + y1) / 2, n = 28;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU; pts.push([x - side / 2 + side * i / n, mid + (i / n - 0.5) * 0.3 + r * sin(a), r - r * cos(a)]); }
  pts.push([x, y1, 0]);
  return { pts, look: 'loop' };
};
const spiral = (x, y, r, turns, h0, end) => {
  const pts = [[x, y - r - 0.7, h0]], n = Math.round(turns * 20);
  for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * turns * TAU; pts.push([x + r * cos(a), y + r * sin(a), h0 - (h0 - 0.12) * i / n]); }
  pts.push(end);
  return { pts, look: 'slide' };
};

export const COURSES = [
  { id: 'pier', name: 'The Pier', blurb: 'Windmills, arcade bumpers and a lot of sea' },
  { id: 'bakery', name: 'The Bakery', blurb: 'Whisks, conveyor belts and slippery icing' },
  { id: 'snow', name: 'The Snow Globe', blurb: 'Ice, penguins and a loop-the-loop' }
];

export const HOLES = [
  // ---- The Pier
  { course: 0, name: 'Gangplank', par: 2, tee: [0, 1], cup: [0, 12.6],
    floors: [rect(-1.5, 0, 1.5, 4.5), rect(-1.5, 4.5, 1.5, 6.5, { h2: 0.55 }), rect(-1.5, 6.5, 1.5, 7.5, { h: 0.55 }), rect(-1.5, 7.5, 1.5, 9.5, { h: 0.55, h2: 0 }), rect(-2.2, 9.5, 2.2, 14.2)],
    bumpers: [[-1.25, 11, 0.32], [1.25, 11, 0.32]], boxes: [[0, 7]], way: [[0, 1], [0, 12.6]] },
  { course: 0, name: 'The Old Windmill', par: 2, tee: [0, 1], cup: [3.9, 10.6],
    floors: [rect(-2, 0, 2, 8), rect(-2, 8, 5.4, 12.6)], blocks: [box(-2, 5.2, -0.62, 6.8, 0.9, 'mill'), box(0.62, 5.2, 2, 6.8, 0.9, 'mill')],
    gates: [{ a: [-0.62, 5.2], b: [0.62, 5.2], sails: 4, w: 0.95, shut: 0.36 }], boxes: [[-1.2, 11.6]], way: [[0, 1], [0, 9.6], [3.9, 10.6]] },
  { course: 0, name: 'Penny Arcade', par: 3, tee: [0, 1], cup: [0, 13.4],
    floors: [rect(-3.4, 0, 3.4, 15)],
    bumpers: [[-1.5, 6.2, 0.5], [1.5, 6.2, 0.5], [0, 8.2, 0.55], [-2.3, 9.6, 0.42], [2.3, 9.6, 0.42], [-0.95, 11.7, 0.36], [0.95, 11.7, 0.36]],
    walls: [[-3.4, 3.4, -2.2, 4.6], [3.4, 3.4, 2.2, 4.6]], boxes: [[-2.7, 12.6], [2.7, 12.6]], way: [[0, 1], [0, 5], [1.7, 8.2], [1.9, 11], [0, 13.4]] },
  { course: 0, name: 'Mind the Gap', par: 3, tee: [0, 1], cup: [-1, 14.8],
    floors: [rect(-1.5, 0, 1.5, 6), rect(-1.5, 6, 1.5, 8, { h2: 0.7 }), rect(-2.8, 10.4, 3.6, 16.4), rect(1.5, 1.6, 3.6, 4.6), rect(2.3, 4.6, 3.6, 10.4)],
    gaps: [[-1.5, 8, 1.5, 8], [-2.8, 10.4, 2.3, 10.4]], boxes: [[2.95, 8]], way: [[0, 1], [0, 8], [-1, 14.8]] },
  { course: 0, name: 'Helter Skelter', par: 3, tee: [0, 1], cup: [1.7, 17.2],
    floors: [rect(-1.5, 0, 1.5, 3.6), rect(-1.5, 3.6, 1.5, 6.4, { h2: 1 }), rect(-1.5, 6.4, 1.5, 9, { h: 1 }), rect(-2.8, 13.4, 2.8, 18.6)],
    walls: [[-1.5, 7.2, -0.4, 8.5], [1.5, 7.2, 0.4, 8.5]], rails: [spiral(0, 10.9, 1.5, 1.5, 1, [0, 13.8, 0])],
    boxes: [[-1.8, 17.4]], bumpers: [[-0.3, 16.4, 0.4]], way: [[0, 1], [0, 8.7], [0, 13.8], [1.7, 17.2]] },
  { course: 0, name: 'The Carousel', par: 3, tee: [0, 1], cup: [0, 15.4],
    floors: [rect(-4 * T8, 0, 4 * T8, 4), oct(0, 8, 4), rect(-4 * T8, 12, 4 * T8, 16.8)],
    rotors: [{ x: 0, y: 8, arms: 3, len: 2.9, w: 0.8, look: 'carousel' }], bumpers: [[0, 13.2, 0.35]], boxes: [[-3.2, 8], [3.2, 8]], way: [[0, 1], [0, 4.4], [3.3, 8], [0.8, 12.6], [0, 15.4]] },

  // ---- The Bakery
  { course: 1, name: 'Victoria Sponge', par: 2, tee: [0, 1], cup: [0, 10],
    floors: [rect(-1.45, 0, 1.45, 3.4), rect(-3.5 * T8, 3.4, 3.5 * T8, 6, { h2: 0.8 }), oct(0, 9.5, 3.5, { h: 0.8 })].map((f, i) => i ? f : rect(-3.5 * T8, 0, 3.5 * T8, 3.4)),
    bumpers: [[-1.7, 10.6, 0.36], [1.7, 10.6, 0.36], [0, 12, 0.36]], boxes: [[2.4, 8.8]], way: [[0, 1], [0, 10]] },
  { course: 1, name: 'Bun Belts', par: 3, tee: [0, 1], cup: [0, 14.2],
    floors: [rect(-2.4, 0, 2.4, 4), rect(-2.4, 4, 1.4, 6.2, { belt: [2.6, 0] }), rect(1.4, 4, 2.4, 6.2), rect(-2.4, 6.2, 2.4, 8.4), rect(-1.4, 8.4, 2.4, 10.6, { belt: [-2.6, 0] }), rect(-2.4, 8.4, -1.4, 10.6), rect(-2.4, 10.6, 2.4, 15.6)],
    bumpers: [[-1.1, 12.6, 0.4], [1.1, 12.6, 0.4]], boxes: [[0, 7.3]], way: [[0, 1], [0, 14.2]] },
  { course: 1, name: 'Whisk Me Away', par: 3, tee: [0, 1], cup: [0, 13.6],
    floors: [rect(-3, 0, 3, 15)], rotors: [{ x: -1.3, y: 5.4, arms: 2, len: 1.45, w: 1.9, look: 'whisk' }, { x: 1.3, y: 9.2, arms: 2, len: 1.45, w: -1.9, look: 'whisk' }],
    patches: [{ x: -1.8, y: 11.4, r: 0.9, s: 'glue' }, { x: 1.9, y: 13, r: 0.8, s: 'glue' }], boxes: [[2.3, 5.4], [-2.3, 9.2]], way: [[0, 1], [0.6, 7.3], [0, 13.6]] },
  { course: 1, name: 'Toast Launch', par: 2, tee: [0, 1], cup: [1.4, 16],
    floors: [rect(-1.3, 0, 1.3, 5), rect(-1.3, 5, 1.3, 7, { h2: 0.9 }), rect(-3, 11, 3, 18.4, { h: 0.7 })], gaps: [[-1.3, 7, 1.3, 7], [-3, 11, 3, 11]],
    boosts: [{ x: 0, y: 3.9, r: 0.75, d: [0, 1], v: 11.6 }], bumpers: [[-1.2, 15.6, 0.45]], boxes: [[-2, 17.4]], way: [[0, 1], [0, 13], [1.4, 16]] },
  { course: 1, name: 'Rolling Pins', par: 3, tee: [0, 1], cup: [0, 15],
    floors: [rect(-2.7, 0, 2.7, 16.4)], sliders: [{ x: 0, y: 4.8, w: 2.2, d: 0.5, dx: 1.5, dy: 0, sp: 1.5, ph: 0, look: 'pin' }, { x: 0, y: 8.2, w: 2.2, d: 0.5, dx: 1.5, dy: 0, sp: 1.5, ph: 2.1, look: 'pin' }, { x: 0, y: 11.6, w: 2.2, d: 0.5, dx: 1.5, dy: 0, sp: 1.5, ph: 4.2, look: 'pin' }],
    patches: [{ x: 0, y: 6.5, r: 0.8, s: 'glue' }], boxes: [[-2.1, 9.9], [2.1, 13.4]], way: [[0, 1], [0, 15]] },
  { course: 1, name: 'Sticky Toffee', par: 3, tee: [2.5, 1], cup: [-2.5, 2.2],
    floors: [rect(1, 0, 4, 8), ...bend(0, 8, 1, 4, 0, 1, 12), rect(-4, 0.8, -1, 8)],
    rails: [{ pts: [[1.3, 4.2, 0], [0.5, 4.2, 0], [-0.5, 4.2, 0], [-1.3, 4.2, 0]], look: 'pipe', two: true }],
    patches: [{ x: 0, y: 9.7, r: 0.8, s: 'glue' }, { x: -2.6, y: 5.6, r: 0.7, s: 'glue' }], boxes: [[0, 11.3]], way: [[2.5, 1], [2.5, 8], [1.77, 9.77], [0, 10.5], [-1.77, 9.77], [-2.5, 8], [-2.5, 2.2]] },

  // ---- The Snow Globe
  { course: 2, name: 'Fresh Powder', par: 2, tee: [0, 1], cup: [2.9, 13],
    floors: [rect(-1.5, 0, 1.5, 4), rect(-1.5, 4, 4.4, 10, { s: 'ice' }), rect(1.4, 10, 4.4, 14.4)],
    blocks: [box(-0.6, 7.2, 0.9, 8.2, 0.8, 'ice')], bumpers: [[3.6, 5, 0.4]], boxes: [[-0.8, 9.2]], way: [[0, 1], [2.2, 7], [2.9, 13]] },
  { course: 2, name: 'Penguin Crossing', par: 3, tee: [0, 1], cup: [0, 14.6],
    floors: [rect(-2.8, 0, 2.8, 4), rect(-2.8, 4, 2.8, 12, { s: 'ice' }), rect(-2.8, 12, 2.8, 16)],
    sliders: [[-1.5, 5.6, 0, 1.2], [1.5, 5.6, 0, 1.2], [0, 7.8, 1.6, -1.4], [-1.5, 10, 3, 1.2], [1.5, 10, 3, 1.2]].map(([x, y, ph, sp]) => ({ x, y, w: 0.75, d: 0.6, dx: 1.1, dy: 0, sp, ph, look: 'penguin' })),
    boxes: [[-2.2, 7.8], [2.2, 7.8]], way: [[0, 1], [0, 14.6]] },
  { course: 2, name: 'The Big Loop', par: 2, tee: [0, 1], cup: [-1.4, 14.6],
    floors: [rect(-1.6, 0, 1.6, 4.6), rect(-0.65, 4.6, 0.65, 10.4), rect(-2.6, 10.4, 2.6, 16)], walls: [[-1.6, 3.4, -0.65, 4.6], [1.6, 3.4, 0.65, 4.6]],
    boosts: [{ x: 0, y: 4.5, r: 0.7, d: [0, 1], v: 11 }], rails: [loop(0, 5.6, 9.4, 1.35)], bumpers: [[1.2, 13.4, 0.42], [-0.3, 15.2, 0.3]], boxes: [[1.8, 15]], way: [[0, 1], [0, 10.4], [-1.4, 14.6]] },
  { course: 2, name: 'Avalanche', par: 3, tee: [0, 1], cup: [0, 15.4],
    floors: [rect(-2, 0, 2, 4), rect(-2, 4, 2, 7, { h2: 0.8 }), rect(-2, 7, 2, 9.4, { h: 0.8 }), rect(-2, 9.4, 2, 12, { h: 0.8, h2: 1.6 }), rect(-2.8, 12, 2.8, 16.8, { h: 1.6 })],
    sliders: [{ x: 0, y: 8.3, w: 0.9, d: 0.9, dx: 1.3, dy: 0, sp: 1.3, ph: 0, look: 'snowball' }], bumpers: [[-1.4, 14, 0.4], [1.4, 14, 0.4]], boxes: [[-1.5, 8.2], [2.2, 16.1]], way: [[0, 1], [0, 15.4]] },
  { course: 2, name: 'Frozen Pond', par: 3, tee: [0, 1], cup: [0, 8.4],
    floors: [rect(-4.4 * T8, 0, 4.4 * T8, 4), oct(0, 8.4, 4.4, { s: 'ice' })], patches: [{ x: 0, y: 8.4, r: 1.15, s: 'felt' }],
    sliders: [{ x: 0, y: 6, w: 0.75, d: 0.6, dx: 2, dy: 0, sp: 1.1, ph: 0, look: 'penguin' }], bumpers: [[-2.6, 8.4, 0.42], [2.6, 8.4, 0.42], [0, 11.4, 0.42]], boxes: [[-2.4, 11], [2.4, 11]], way: [[0, 1], [0, 8.4]] },
  { course: 2, name: 'Sleigh Ride', par: 3, tee: [0, 1], cup: [-1.8, 20.4],
    floors: [rect(-1.4, 0, 1.4, 5), rect(-1.4, 5, 1.4, 7, { h2: 0.7 }), rect(-3, 9.8, 3, 15), rect(0.8, 15, 3, 18.4, { s: 'ice' }), rect(-3, 18.4, 3, 21.8)], gaps: [[-1.4, 7, 1.4, 7], [-3, 9.8, 3, 9.8]],
    boosts: [{ x: 0, y: 4, r: 0.75, d: [0, 1], v: 9.5 }], rotors: [{ x: 0, y: 12.8, arms: 2, len: 1.5, w: 1.2, look: 'candy' }],
    rails: [{ pts: [[-2, 14.7, 0], [-2, 15.6, 0], [-2, 17.8, 0], [-2, 18.7, 0]], look: 'pipe', two: true }],
    boxes: [[1.9, 16.6], [2.3, 20.8]], way: [[0, 1], [0, 11], [-2, 14.7], [-2, 18.7], [-1.8, 20.4]] }
];
