// The 12 things in the van. Sizes are in metres and weights in kilograms, both squeezed so that a piano feels heavy
// without crushing everything. Shapes are measured from the middle of the item, lying the way it is first offered.
//   box: [x, y, width, height, turn]   circle: [x, y, radius]   poly: corner points, anticlockwise
export const STEADY = 0, AWKWARD = 1, DAFT = 2;
export const TYPES = ['Steady', 'Awkward', 'Daft'];
const POINTS = [1, 2, 4];

const arc = (r, from, to, n, cy) => Array.from({ length: n }, (_, i) => { const a = from + (to - from) * i / (n - 1); return [Math.sin(a) * r, cy - Math.cos(a) * r]; });
const DEFS = {
  mattress: { name: 'Mattress', type: STEADY, w: 2, h: 0.3, mass: 3, bounce: 0.15, end: true, hint: 'A little bouncy', parts: [{ box: [0, 0, 2, 0.3] }] },
  table: { name: 'Coffee table', type: STEADY, w: 1.2, h: 0.5, mass: 2, hint: 'Nothing wrong with it', parts: [{ box: [0, 0.19, 1.2, 0.12] }, { box: [-0.51, -0.06, 0.12, 0.38] }, { box: [0.51, -0.06, 0.12, 0.38] }] },
  bookcase: { name: 'Bookcase', type: STEADY, w: 1.8, h: 0.5, mass: 3, end: true, hint: 'Tall and thin on its end', parts: [{ box: [0, 0, 1.8, 0.5] }] },
  washer: { name: 'Washing machine', type: STEADY, w: 0.9, h: 0.9, mass: 6, hint: 'Very heavy', parts: [{ box: [0, 0, 0.9, 0.9] }] },
  sofa: { name: 'Sofa', type: AWKWARD, w: 2, h: 0.8, mass: 4, end: true, hint: 'Its arms stick up', parts: [{ box: [0, -0.18, 1.5, 0.44] }, { box: [-0.87, 0, 0.26, 0.8] }, { box: [0.87, 0, 0.26, 0.8] }] },
  bathtub: { name: 'Bathtub', type: AWKWARD, w: 1.8, h: 0.6, mass: 5, end: true, hint: 'It rocks', parts: [{ poly: [[-0.38, -0.3], [0.38, -0.3], [0.62, -0.24], [0.78, -0.06], [0.9, 0.3], [-0.9, 0.3], [-0.78, -0.06], [-0.62, -0.24]] }] },
  lamp: { name: 'Floor lamp', type: AWKWARD, w: 1.8, h: 0.4, mass: 1.5, end: true, hint: 'Long and top-heavy', parts: [{ box: [-0.12, 0, 1.4, 0.07] }, { box: [-0.86, 0, 0.08, 0.4] }, { poly: [[0.5, -0.2], [0.9, -0.12], [0.9, 0.12], [0.5, 0.2]] }] },
  armchair: { name: 'Armchair', type: AWKWARD, w: 1, h: 0.9, mass: 3, hint: 'Its back slopes', parts: [{ box: [0, -0.23, 1, 0.44] }, { poly: [[-0.5, -0.01], [-0.12, -0.01], [-0.3, 0.45], [-0.5, 0.45]] }] },
  piano: { name: 'Grand piano', type: DAFT, w: 1.6, h: 0.9, mass: 8, end: true, hint: 'Heavy and lopsided', parts: [{ box: [0, 0.25, 1.6, 0.4] }, { box: [-0.66, -0.2, 0.16, 0.5] }, { box: [0.3, -0.2, 0.16, 0.5] }] },
  horse: { name: 'Rocking horse', type: DAFT, w: 1.2, h: 0.7, mass: 2, damp: 0.12, hint: 'Won’t keep still', parts: [{ poly: arc(1.15, -0.54, 0.54, 9, 0.8) }, { box: [0, 0.03, 0.62, 0.3] }, { box: [0.4, 0.2, 0.24, 0.3, 0.25] }] },
  ball: { name: 'Exercise ball', type: DAFT, w: 0.8, h: 0.8, mass: 1.5, bounce: 0.3, damp: 2.4, hint: 'It’s a ball', parts: [{ circle: [0, 0, 0.4] }] },
  cat: { name: 'Grumpy cat', type: DAFT, w: 0.6, h: 0.35, mass: 1.5, hop: true, hint: 'Hops once', parts: [{ box: [0, 0, 0.6, 0.35] }] }
};
export const ITEMS = Object.fromEntries(Object.entries(DEFS).map(([id, d]) => [id, { id, points: POINTS[d.type], tokens: d.type, bounce: 0, ...d }]));
export const KINDS = Object.keys(ITEMS);
export const ofType = t => KINDS.filter(k => ITEMS[k].type === t);

// Two things to choose from: one safer, one dafter. n is how many are on the tower and recent the last few kinds offered.
export function offer(n, recent, random) {
  const pick = (type, not) => { const all = ofType(type).filter(k => k !== not), fresh = all.filter(k => !recent.includes(k)), L = fresh.length ? fresh : all; return L[Math.floor(random() * L.length)]; };
  const r = random(), s = random();
  const safe = r < (n < 3 ? 1 : n < 8 ? 0.75 : 0.5) ? STEADY : AWKWARD;
  const daft = safe === AWKWARD || s < (n < 3 ? 0.2 : n < 8 ? 0.5 : 0.75) ? DAFT : AWKWARD;
  return [pick(safe), pick(daft)];
}
