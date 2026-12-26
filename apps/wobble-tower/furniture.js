// What each item looks like. The physics shapes in items.js stay the truth: these only dress them.
import { BoxGeometry, BufferAttribute, Color, ExtrudeGeometry, Shape, SphereGeometry, mergeGeometries } from './vendor/three.js';
import { ITEMS } from './items.js';

export const DEPTH = 0.8;                                                 // front to back, the same for everything
export const COLOURS = { mattress: '#9fc6ff', table: '#c98a4b', bookcase: '#a6603a', washer: '#e8eef6', sofa: '#ff7f6b', bathtub: '#7fd8d2', lamp: '#ffc94d', armchair: '#8f7be8', piano: '#3b3350', horse: '#ffb3c7', ball: '#5ecf7a', cat: '#8d94a3' };
export function paint(g, colour) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new BufferAttribute(a, 3)); return g;
}
// The bare physics shape, given depth.
export function plain(kind, colour = COLOURS[kind], deep = DEPTH) {
  return mergeGeometries(ITEMS[kind].parts.map(p => {
    if (p.circle) return paint(new SphereGeometry(p.circle[2], 24, 16).translate(p.circle[0], p.circle[1], 0), colour);
    if (p.box) { const [x, y, w, h, t = 0] = p.box; return paint(new BoxGeometry(w, h, deep).rotateZ(t).translate(x, y, 0), colour); }
    const s = new Shape(); p.poly.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); return paint(new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2), colour);
  }));
}
const made = new Map();
export function model(kind) { if (!made.has(kind)) made.set(kind, plain(kind)); return made.get(kind); }
