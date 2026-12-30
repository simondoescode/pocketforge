// Sticks simple rounded shapes together into one coloured mesh.
import { BufferAttribute, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Mesh, mergeGeometries, RoundedBoxGeometry, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from './vendor/three.js';
import { vinyl } from './light.js';
// How finely everything is cut. Slower tablets get fewer facets; the shapes stay the same.
let fine = 1; export const setFine = v => { fine = v; }; export const isFine = () => fine === 1;
const seg = (n, least = 5) => fine === 1 ? n : Math.max(Math.min(n, least), Math.round(n * fine));
export const ball = (r, a = 0, b = 0) => { if (!a) { a = r < 0.03 ? 12 : r < 0.07 ? 18 : r < 0.14 ? 26 : 34; b = Math.round(a * 0.7); } return new SphereGeometry(r, seg(a, 8), seg(b, 6)); }, box = (w, h, d, r = 0.04, k = 3) => new RoundedBoxGeometry(w, h, d, fine === 1 ? k : Math.min(k, 2), Math.min(r, w / 2.01, h / 2.01, d / 2.01)), tube = (r, h, r2 = r, n = 32) => new CylinderGeometry(r2, r, h, seg(n, 6)), pill = (r, h) => new CapsuleGeometry(r, h, seg(6, 3), seg(18, 8)), cone = (r, h, n = 28) => new ConeGeometry(r, h, n < 9 ? n : seg(n, 9)), ring = (r, t, arc = 6.2832, n = 52) => new TorusGeometry(r, t, seg(t < 0.03 ? 9 : 14, 6), seg(n, 16), arc);
export const lathe = (pts, n = 40, smooth = 0) => new LatheGeometry(smooth ? new CatmullRomCurve3(pts.map(p => new Vector3(p[0], p[1], 0))).getPoints(pts.length * smooth).map(p => new Vector2(Math.max(0, p.x), p.y)) : pts.map(p => new Vector2(...p)), seg(n, 12));
export const rope = (pts, r, n = 28) => new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), seg(n, 8), r, r < 0.016 ? 6 : seg(10, 6));
// A round shape with soft lumps, for leaves, clouds and stuffing.
export const lumpy = (r, by = 0.12, n = 5, a = 30, b = 20) => { const g = new SphereGeometry(r, seg(a), seg(b)), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / r, y = P.getY(i) / r, z = P.getZ(i) / r, k = 1 + by * (Math.abs(Math.sin(x * n + 1) * Math.sin(y * n + 2) * Math.sin(z * n)) ** 0.6 - 0.35); P.setXYZ(i, x * r * k, y * r * k, z * r * k); } g.computeVertexNormals(); return g; };
export function starShape(r, inner = 0.55, n = 5) { const s = new Shape(), P = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, q = i % 2 ? r * inner : r; P.push(new Vector2(Math.cos(a) * q, Math.sin(a) * q)); } const mid = (a, b) => a.clone().lerp(b, 0.5); s.moveTo(...mid(P[P.length - 1], P[0]).toArray()); P.forEach((p, i) => { const m = mid(p, P[(i + 1) % P.length]); s.quadraticCurveTo(p.x, p.y, m.x, m.y); }); return s; }
export function heartShape(r) { const s = new Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 0.5, -r * 0.55, -r * 1.15, -r * 0.1, -r * 1.05, r * 0.4); s.bezierCurveTo(-r * 0.95, r * 0.95, -r * 0.2, r * 1.0, 0, r * 0.45); s.bezierCurveTo(r * 0.2, r * 1.0, r * 0.95, r * 0.95, r * 1.05, r * 0.4); s.bezierCurveTo(r * 1.15, -r * 0.1, r * 0.5, -r * 0.55, 0, -r); return s; }
export function moonShape(r) { const s = new Shape(); s.moveTo(r * 0.35, r * 0.94); s.bezierCurveTo(-r * 0.6, r * 1.25, -r * 1.35, r * 0.45, -r * 1.05, -r * 0.4); s.bezierCurveTo(-r * 0.75, -r * 1.2, r * 0.35, -r * 1.25, r * 0.85, -r * 0.55); s.bezierCurveTo(r * 0.1, -r * 0.65, -r * 0.4, -r * 0.25, -r * 0.35, r * 0.25); s.bezierCurveTo(-r * 0.3, r * 0.6, -r * 0.1, r * 0.85, r * 0.35, r * 0.94); return s; }
export const puffy = (shape, d = 0.03, b = 0.02) => { const g = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg(5, 3), curveSegments: seg(11, 6) }); g.translate(0, 0, -d / 2); return g; };
export const star = (r, d = 0.03, b = 0.02) => puffy(starShape(r), d, b), heart = (r, d = 0.03, b = 0.02) => puffy(heartShape(r), d, b);

// Colours that are always gold, and how each kind of stuff behaves: metal, cloth, wood.
const GOLD = ['#ffd257', '#ffc832', '#ffc93c', '#ffc13c', '#ffc21f', '#e8a21c', '#ffe3b0'];
const near = (x, y, z, q) => {
  x = Math.abs(x - q.x); y = Math.abs(y - q.y); z = Math.abs(z - q.z);
  if (q.square) { x = Math.max(0, x - q.a); y = Math.max(0, y - q.b); z = Math.max(0, z - q.c); const d = Math.sqrt(x * x + y * y + z * z); return d > 0 ? d : -0.01; }
  x /= q.a; y /= q.b; z /= q.c; const u = Math.sqrt(x * x + y * y + z * z); x /= q.a; y /= q.b; z /= q.c; const v = Math.sqrt(x * x + y * y + z * z); return v < 1e-6 ? -0.01 : u * (u - 1) / v;
};

export class Build {
  constructor() { this.parts = []; }
  // at: place, turn: turns, size: stretch. fade: a second colour towards the top.
  add(geo, color, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, fade, lit = 0, dark = 0, metal = GOLD.includes(color) ? 1 : 0, cloth = 0, wood = 0 } = {}) {
    const g = geo, hollow = /Torus|Tube/.test(g.type), square = !!g.parameters?.depth || /Box/.test(g.type), n = g.attributes.position.count; for (const k in g.attributes) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    const c = new Color(color), f = fade && new Color(fade), t = new Float32Array(n * 3), m = new Float32Array(n * 3), l = new Float32Array(n).fill(lit), q = new Color(), ao = new Float32Array(n); g.computeBoundingBox(); const { min, max } = g.boundingBox;
    for (let i = 0; i < n; i++) { const u = (g.attributes.position.getY(i) - min.y) / (max.y - min.y || 1); q.copy(c); if (f) q.lerp(f, u); q.toArray(t, i * 3); ao[i] = 1 - dark * (1 - u); m[i * 3] = metal; m[i * 3 + 1] = cloth; m[i * 3 + 2] = wood; }
    g.setAttribute('tint', new BufferAttribute(t, 3)); g.setAttribute('lit', new BufferAttribute(l, 1)); g.setAttribute('ao', new BufferAttribute(ao, 1)); g.setAttribute('mat', new BufferAttribute(m, 3));
    if (Array.isArray(size)) g.scale(...size); else if (size !== 1) g.scale(size, size, size); if (turn[0]) g.rotateX(turn[0]); if (turn[1]) g.rotateY(turn[1]); if (turn[2]) g.rotateZ(turn[2]); g.translate(...at); g.userData = { hollow, square: square && !turn.some(v => Math.abs(v % (Math.PI / 2)) > 0.05) }; this.parts.push(g); return this;
  }
  // Works out where parts crowd each other, so the creases are darker. floor: it stands on the ground.
  crease(floor) {
    const P = this.parts; if (P.length > 90) return this; const info = P.map(g => { g.computeBoundingBox(); const { min: l, max: h } = g.boundingBox; return { x: (l.x + h.x) / 2, y: (l.y + h.y) / 2, z: (l.z + h.z) / 2, a: Math.max(0.004, (h.x - l.x) / 2), b: Math.max(0.004, (h.y - l.y) / 2), c: Math.max(0.004, (h.z - l.z) / 2), square: g.userData.square, skip: g.userData.hollow }; });
    const big = Math.max(...info.map(q => Math.max(q.a, q.b, q.c))), step = Math.min(0.09, big * 0.22);
    P.forEach((g, me) => { const m = info[me], p = g.attributes.position.array, N = g.attributes.normal.array, ao = g.attributes.ao.array, reach = info.filter((q, i) => i !== me && !q.skip && Math.max(q.a, q.b, q.c) > 0.03 && Math.abs(q.x - m.x) < q.a + m.a + step && Math.abs(q.y - m.y) < q.b + m.b + step && Math.abs(q.z - m.z) < q.c + m.c + step); if (!reach.length && !floor) return;
      for (let i = 0, k = 0; i < ao.length; i++, k += 3) { let o = 0; for (let s = 0; s < 2; s++) { const h = s ? step : step * 0.35, x = p[k] + N[k] * h, y = p[k + 1] + N[k + 1] * h, z = p[k + 2] + N[k + 2] * h; let d = floor ? Math.min(h, y + 0.01) : h; for (let r = 0; r < reach.length; r++) d = Math.min(d, near(x, y, z, reach[r])); o += Math.max(0, Math.min(1, (h - d) / h)); } ao[i] *= 1 - 0.27 * o; } });
    return this;
  }
  geo() { for (const g of this.parts) g.userData = {}; return mergeGeometries(this.parts); }
  mesh(gloss = 0.8, o = {}) { if (o.crease !== false) this.crease(o.floor); const m = new Mesh(this.geo(), vinyl({ tinted: true, baked: true, made: true, gloss, ...o })); m.castShadow = m.receiveShadow = true; return m; }
}
