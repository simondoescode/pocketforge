// Sticks simple rounded shapes together into one coloured mesh.
import { BufferAttribute, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Mesh, mergeGeometries, RoundedBoxGeometry, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from './vendor/three.js';
import { vinyl } from './light.js';
export const ball = (r, a = 20, b = 14) => new SphereGeometry(r, a, b), box = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), tube = (r, h, r2 = r, n = 22) => new CylinderGeometry(r2, r, h, n), pill = (r, h) => new CapsuleGeometry(r, h, 6, 14), cone = (r, h, n = 20) => new ConeGeometry(r, h, n), ring = (r, t, arc = 6.2832, n = 32) => new TorusGeometry(r, t, 10, n, arc);
export const lathe = (pts, n = 26, smooth = 0) => new LatheGeometry(smooth ? new CatmullRomCurve3(pts.map(p => new Vector3(p[0], p[1], 0))).getPoints(pts.length * smooth).map(p => new Vector2(Math.max(0, p.x), p.y)) : pts.map(p => new Vector2(...p)), n);
export const rope = (pts, r, n = 24) => new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), n, r, 8);
export function starShape(r, inner = 0.55, n = 5) { const s = new Shape(), P = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, q = i % 2 ? r * inner : r; P.push(new Vector2(Math.cos(a) * q, Math.sin(a) * q)); } const mid = (a, b) => a.clone().lerp(b, 0.5); s.moveTo(...mid(P[P.length - 1], P[0]).toArray()); P.forEach((p, i) => { const m = mid(p, P[(i + 1) % P.length]); s.quadraticCurveTo(p.x, p.y, m.x, m.y); }); return s; }
export function heartShape(r) { const s = new Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 0.5, -r * 0.55, -r * 1.15, -r * 0.1, -r * 1.05, r * 0.4); s.bezierCurveTo(-r * 0.95, r * 0.95, -r * 0.2, r * 1.0, 0, r * 0.45); s.bezierCurveTo(r * 0.2, r * 1.0, r * 0.95, r * 0.95, r * 1.05, r * 0.4); s.bezierCurveTo(r * 1.15, -r * 0.1, r * 0.5, -r * 0.55, 0, -r); return s; }
export const puffy = (shape, d = 0.03, b = 0.02) => { const g = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g; };
export const star = (r, d = 0.03, b = 0.02) => puffy(starShape(r), d, b), heart = (r, d = 0.03, b = 0.02) => puffy(heartShape(r), d, b);

export class Build {
  constructor() { this.parts = []; }
  // at: place, turn: turns, size: stretch. fade: a second colour towards the top.
  add(geo, color, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, fade, lit = 0, dark = 0 } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo; for (const k in g.attributes) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count, c = new Color(color), f = fade && new Color(fade), t = new Float32Array(n * 3), l = new Float32Array(n).fill(lit), q = new Color(), ao = new Float32Array(n); g.computeBoundingBox(); const { min, max } = g.boundingBox;
    for (let i = 0; i < n; i++) { const u = (g.attributes.position.getY(i) - min.y) / (max.y - min.y || 1); q.copy(c); if (f) q.lerp(f, u); q.toArray(t, i * 3); ao[i] = 1 - dark * (1 - u); }
    g.setAttribute('tint', new BufferAttribute(t, 3)); g.setAttribute('lit', new BufferAttribute(l, 1)); g.setAttribute('ao', new BufferAttribute(ao, 1));
    if (Array.isArray(size)) g.scale(...size); else if (size !== 1) g.scale(size, size, size); if (turn[0]) g.rotateX(turn[0]); if (turn[1]) g.rotateY(turn[1]); if (turn[2]) g.rotateZ(turn[2]); g.translate(...at); this.parts.push(g); return this;
  }
  geo() { return mergeGeometries(this.parts); }
  mesh(gloss = 0.8, o = {}) { const m = new Mesh(this.geo(), vinyl({ tinted: true, baked: true, gloss, ...o })); m.castShadow = true; return m; }
}
