// Small helpers for building toys out of coloured shapes, merged so each toy draws in one go.
import * as T from './vendor/three.js';

const M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), C = new T.Color();
// Colour a shape and put it in place: at [x,y,z], turned [rx,ry,rz], sized s (a number or [x,y,z]).
export function part(geo, color, at = [0, 0, 0], turn = [0, 0, 0], s = 1) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const S = Array.isArray(s) ? s : [s, s, s];
  g.applyMatrix4(M.compose(new T.Vector3(...at), Q.setFromEuler(EU.set(...turn)), new T.Vector3(...S)));
  C.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  g.clearGroups();
  return g;
}
export const merge = parts => T.mergeGeometries(parts.flat());
// Set while the scenery is built for a weaker phone or tablet: the same things with far fewer corners. (A box with rounded edges is 300 triangles, a plain one 12.)
export const coarse = { on: false }, few = n => (coarse.on ? Math.max(6, Math.ceil(n * 0.6)) : n);
export const box = (w, h, d, r = 0.08, n = 2) => n < 2 || coarse.on ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r, n = 16) => new T.SphereGeometry(r, few(n), Math.ceil(few(n) * 0.7));
export const tube = (r1, r2, h, n = 18) => new T.CylinderGeometry(r1, r2, h, few(n));
export const ring = (r, t, n = 24, arc = Math.PI * 2) => new T.TorusGeometry(r, t, coarse.on ? 5 : 8, few(n), arc);
export const lathe = (pts, n = 20) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), few(n));
// A side-on outline with rounded corners, given some thickness. Middle of the thickness is z 0.
export function slab(pts, depth, round = 0.12, bevel = 0.08, fine = 1) {
  const soft = coarse.on ? [1, 1] : fine ? [3, 5] : [2, 2];
  const s = new T.Shape(), n = pts.length, v = pts.map(p => new T.Vector2(...p));
  for (let i = 0; i < n; i++) {
    const p = v[i], a = v[(i + n - 1) % n], b = v[(i + 1) % n];
    const da = a.clone().sub(p), db = b.clone().sub(p), r = pts[i][2] ?? round;
    da.setLength(Math.min(r, da.length() / 2)).add(p); db.setLength(Math.min(r, db.length() / 2)).add(p);
    if (i) s.lineTo(da.x, da.y); else s.moveTo(da.x, da.y);
    s.quadraticCurveTo(p.x, p.y, db.x, db.y);
  }
  s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: soft[0], curveSegments: soft[1] });
  return g.translate(0, 0, -depth / 2 + bevel);
}
export function star(r, depth = 0.3, bevel = 0.08) {
  const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.52 : r; p.push([Math.cos(a) * q, Math.sin(a) * q]); }
  return slab(p, depth, r * 0.22, bevel, 0);
}
export function picture(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}
