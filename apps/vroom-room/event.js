// The show round the track: grandstands with a cheering crowd, flags, hoardings, a start arch, floodlights and a big screen.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, slab, picture } from './shapes.js';
import { hash, wind, halos } from './nature.js';
import { choose, strip, posters, printed, spot, SIX } from './ads.js';

const HALF = Math.PI / 2, FRONT = -8.8, ROWS = 6, WIDE = 22;
const beam = (a, b, t, c) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), m = A.clone().add(B).multiplyScalar(0.5), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())); return P(box(t, l, t, 0.01, 1), c, [m.x, m.y, m.z], [e.x, e.y, e.z]); };
// Where the grandstands go: by the start and at the finish. None in the city, where people line the pavement instead.
export const stands = (id, track) => id === 'city' ? [] : [24, track.finish.x - 7];
export const clear = (id, track) => { const s = stands(id, track); return (x, z) => z > -6 || z < -19 || !s.some(q => Math.abs(x - q) < WIDE / 2 + 3); };

const write = (c, s, x, y, size, colour, max) => { c.font = `${size}px Titan,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = colour; c.fillText(s, x, y, max); };
// The hoardings on one picture, each four times as wide as it is tall: the game's own name, then the adverts.
const BOARDS = 1 + SIX;
const boards = ads => printed(512, BOARDS * 128, (c, w) => {
  const row = (i, f) => { c.save(); c.translate(0, i * 128); c.beginPath(); c.rect(0, 0, w, 128); c.clip(); f(); c.fillStyle = '#ffffff30'; c.fillRect(0, 0, w, 6); c.fillStyle = '#0004'; c.fillRect(0, 122, w, 6); c.restore(); };
  row(0, () => { c.fillStyle = '#d92a1f'; c.fillRect(0, 0, w, 128); c.fillStyle = '#ffffff22'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 70, 0); c.lineTo(i * 70 + 30, 0); c.lineTo(i * 70 - 40, 128); c.lineTo(i * 70 - 70, 128); c.fill(); } write(c, 'VROOM ROOM', w / 2, 68, 76, '#fff', 480); });
  ads.forEach((a, i) => row(i + 1, () => strip(c, a)));
});
const pick = (g, i, x0 = 0, x1 = 1) => { const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, x0 + (x1 - x0) * u.getX(k), 1 - (i + 1 - u.getY(k)) / BOARDS); return g; };
// Make a material's shape move with time, by a line of shader that changes `transformed`.
const moving = (mat, line) => { mat.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${line}`); }; mat.customProgramCacheKey = () => line; return mat; };

export function dress(id, track, R, floor, mat) {
  const g = new T.Group(), at = stands(id, track), M = new T.Matrix4(), Q = new T.Quaternion(), U = new T.Vector3(0, 1, 0), C = new T.Color(), night = !!R.night, glows = [], thin = [], L = track.finish.x;
  const many = (geo, list, m = mat, cast = true) => { if (!list.length) { geo.dispose(); return null; } const im = new T.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, a = 0, s = 1, c = '#ffffff'], i) => { im.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(U, a), new T.Vector3(s, s, s))); im.setColorAt(i, C.set(c)); }); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
  const ads = choose(Math.round(L * 7)), art = boards(ads), print = new T.MeshStandardMaterial({ map: art, roughness: 0.45, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: art, emissiveIntensity: night ? 0.55 : 0.06 });
  // --- grandstands
  const steel = '#aeb6be', o = []; for (let r = 0; r < ROWS; r++) { const y = 1.6 + r * 0.82, z = -r * 1.02; o.push(P(box(WIDE, 0.16, 1.02, 0.02, 1), '#c9ced3', [0, y, z]), P(box(WIDE, 0.68, 0.06, 0.01, 1), '#7c848d', [0, y - 0.42, z + 0.48]), P(box(WIDE - 0.5, 0.14, 0.4, 0.03, 1), r % 2 ? R.paint : '#f1f3f5', [0, y + 0.4, z - 0.22])); }
  for (let x = -WIDE / 2; x <= WIDE / 2 + 0.1; x += WIDE / 5) { o.push(beam([x, 0, 0.3], [x, 1.5, 0.3], 0.14, steel), beam([x, 0, -5.4], [x, 9.6, -5.4], 0.2, steel), beam([x, 9.6, -5.4], [x, 10.2, 1.2], 0.18, steel), beam([x, 7, -5.4], [x, 9.95, -1.6], 0.12, steel), beam([x, 0, 0.3], [x, 5.4, -5.3], 0.12, steel)); }
  for (let i = 0; i < 11; i++) o.push(P(box(WIDE / 11, 0.1, 7.2, 0.02, 1), i % 2 ? '#f4f5f7' : R.paint, [-WIDE / 2 + (i + 0.5) * WIDE / 11, 10.05, -2.1], [-0.09, 0, 0]));
  o.push(P(box(WIDE + 0.4, 0.5, 0.12, 0.02, 1), R.paint, [0, 10.25, 1.52])); many(merge(o), at.map(x => [x, floor, FRONT]));
  at.forEach((x, s) => { const sign = []; for (let i = 0; i < 4; i++) sign.push(pick(new T.PlaneGeometry(5.4, 1.35), 1 + (i + s * 4) % SIX).translate((i - 1.5) * 5.45, 0.82, 0.58)); many(T.mergeGeometries(sign), [[x, floor, FRONT]], print, false); });
  // --- people
  const folk = []; at.forEach((x0, s) => { for (let r = 0; r < ROWS; r++) for (let i = 0; i < 30; i++) if (hash(i * 3.7 + s * 91, r * 5.3) > 0.16) folk.push([x0 - WIDE / 2 + 0.7 + i * 0.71 + hash(i, r) * 0.2, floor + 1.7 + r * 0.82, FRONT - 0.05 - r * 1.02, (hash(r, i) - 0.5) * 0.7, 0.9 + hash(i + 9, r) * 0.22]); });
  if (id === 'city') for (let x = -4; x < L + 12; x += 0.8) if (hash(x * 1.3, 4) > 0.42) folk.push([x + hash(x, 2) * 0.5, floor + 0.25, -17.9 - hash(x, 7) * 1.2, (hash(x, 9) - 0.5) * 0.8, 1 + hash(x, 5) * 0.2]);
  for (let i = folk.length - 1; i > 0; i--) { const j = Math.floor(hash(i, 77) * (i + 1)); [folk[i], folk[j]] = [folk[j], folk[i]]; }
  const hop = 'float q=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7;transformed.y+=pow(abs(sin(wind*(2.6+fract(q)*1.6)+q)),2.)*.2;', cheer = moving(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), hop), wear = ['#e23a2e', '#f4f5f7', '#2a7fe0', '#ffc226', '#23a566', '#ef6aa8', '#22262e', '#ff8a2c', R.paint];
  const skin = ['#f1c7a3', '#d9a277', '#a66f48', '#6d452c', '#f5d5b8'], torso = merge([P(new T.CylinderGeometry(0.17, 0.2, 0.62, 7, 1, true), '#ffffff', [0, 0.82, 0]), P(new T.CylinderGeometry(0.19, 0.15, 0.55, 6, 1, true), '#4a5266', [0, 0.28, 0]), ...[1, -1].map(k => P(new T.CylinderGeometry(0.05, 0.065, 0.56, 5), '#ffffff', [k * 0.27, 1.26, 0], [0, 0, -k * 0.35]))]);
  const heads = merge([P(new T.SphereGeometry(0.165, 8, 6), '#ffffff', [0, 1.32, 0]), ...[1, -1].map(k => P(new T.IcosahedronGeometry(0.075, 0), '#ffffff', [k * 0.38, 1.56, 0]))]);
  const hair = P(new T.SphereGeometry(0.18, 7, 3, 0, 7, 0, 1.5), '#ffffff', [0, 1.35, 0]), group = new Map(); folk.forEach((p, i) => { const k = Math.round(p[0] / 50); (group.get(k) || group.set(k, []).get(k)).push([p, i]); });
  // One lot of people for each stretch, so that the ones off screen are never drawn.
  for (const l of group.values()) for (const [geo, colour] of [[torso, i => wear[Math.floor(hash(i, 3) * wear.length)]], [heads, i => skin[Math.floor(hash(i, 8) * 5)]], [hair, i => ['#2a1c14', '#5b3a1e', '#e23a2e', '#15161a', '#c98f3a', '#1668d8'][Math.floor(hash(i, 12) * 6)]]]) { const m = many(geo, l.map(([p, i]) => [...p, colour(i)]), cheer, false); m.frustumCulled = true; m.computeBoundingSphere(); m.all = l.length; thin.push(m); }
  // --- flags along the way
  const cloth = picture(64, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#0002'; c.fillRect(0, h * 0.72, w, h * 0.28); for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) { c.fillStyle = '#15181f'; c.fillRect(x * 16, h - 48 + y * 16, 16, 16); } c.save(); c.translate(w / 2 + 2, h * 0.4); c.rotate(-HALF); write(c, 'VROOM', 0, 0, 46, '#15181f', 170); c.restore(); });
  const sail = new T.PlaneGeometry(1.15, 4.4, 5, 12), sp = sail.attributes.position; for (let i = 0; i < sp.count; i++) { const v = sp.getY(i) / 4.4 + 0.5; sp.setX(i, (sp.getX(i) + 0.575) * Math.min(1, 0.45 + 0.75 * Math.sqrt(Math.max(0, 1.02 - v)))); sp.setY(i, sp.getY(i) + 3.6); } sail.computeVertexNormals();
  const spots = []; for (let x = 4, i = 0; x < L; x += 11, i++) if (!at.some(s => Math.abs(s - x) < WIDE / 2 + 1)) spots.push([x, floor, id === 'city' ? -7.9 : -7.4, (hash(i, 1) - 0.5) * 0.3, 1.12, i % 3 ? i % 3 > 1 ? '#ffffff' : '#ffc62a' : R.paint]);
  many(sail, spots, moving(new T.MeshStandardMaterial({ map: cloth, side: T.DoubleSide, roughness: 0.7 }), 'float q=wind*4.+instanceMatrix[3].x;transformed.z+=sin(q-position.x*3.-position.y*.8)*.16*position.x;')); many(merge([P(tube(0.03, 0.05, 6, 6), '#d8dde2', [0, 3, 0]), P(tube(0.3, 0.36, 0.14, 10), '#2a2e35', [0, 0.07, 0])]), spots);
  // --- the start gantry: held up from the far side only, so nothing comes between the car and whoever is driving
  { const x = 12.5, r = track.zAt(x), h = r.y + 4.5 - floor, o = [], c = steel; for (const [u, v] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) o.push(beam([u, 0, -3 + v], [u, h + 1.1, -3 + v], 0.12, c)); for (let y = 0; y < h; y += 1.3) o.push(beam([-0.35, y, -2.65], [0.35, y + 1.3, -2.65], 0.07, c), beam([-0.35, y, -3.35], [-0.35, y + 1.3, -2.65], 0.07, c), beam([0.35, y, -2.65], [0.35, y + 1.3, -3.35], 0.07, c));
    for (const y of [h, h + 1.1]) for (const u of [-0.35, 0.35]) o.push(beam([u, y, -3.3], [u, y, 2.7], 0.12, c)); for (let z = -2.6, i = 0; z < 2.6; z += 0.88, i++) for (const u of [-0.35, 0.35]) o.push(beam([u, h + (i % 2 ? 1.1 : 0), z], [u, h + (i % 2 ? 0 : 1.1), z + 0.88], 0.07, c)); o.push(P(box(0.1, 1.5, 5.4, 0.02, 1), '#1d2128', [-0.46, h + 0.55, 0]), P(box(1.6, 0.4, 1.6, 0.05, 1), '#a3a19b', [0, 0.2, -3]));
    const g2 = new T.Group(), m = new T.Mesh(merge(o), mat), s = new T.Mesh(pick(new T.PlaneGeometry(5.2, 1.3), 0), print), bulbs = new T.Mesh(merge([-2.2, -1.1, 0, 1.1, 2.2].map(z => P(box(0.16, 0.22, 0.6, 0.03, 1), '#fff', [-0.5, h - 0.28, z]))), new T.MeshBasicMaterial({ color: new T.Color('#fff0c8').multiplyScalar(night ? 2 : 1.2) })); m.castShadow = true; s.position.set(-0.53, h + 0.55, 0); s.rotation.y = -HALF; g2.add(m, s, bulbs); g2.position.set(x, floor, r.z); g2.rotation.y = -r.yaw; g.add(g2); if (night) for (const z of [-2.2, 0, 2.2]) glows.push([x - 0.6, floor + h - 0.3, r.z + z, 3, '#ffe2a8']); }
  // --- floodlights, and searchlights after dark
  const masts = []; for (const x of id === 'city' ? [30, L * 0.5, L - 8] : at.flatMap(s => [s - WIDE / 2 - 1.4, s + WIDE / 2 + 1.4])) masts.push([x, floor, id === 'city' ? -8.4 : FRONT - 5.6]);
  const cells = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) cells.push([-1.05 + i * 0.7, 14.6 + j * 0.62]);
  many(merge([beam([-0.35, 0, 0], [-0.18, 14, 0], 0.13, steel), beam([0.35, 0, 0], [0.18, 14, 0], 0.13, steel), ...Array.from({ length: 9 }, (_, i) => beam([i % 2 ? 0.32 : -0.32, i * 1.5, 0], [i % 2 ? -0.3 : 0.3, i * 1.5 + 1.5, 0], 0.07, steel)), P(box(3, 2, 0.16, 0.04, 1), '#2b3037', [0, 15.2, 0]), ...cells.map(([x, y]) => P(tube(0.27, 0.2, 0.16, 12), '#8d949c', [x, y, 0.16], [HALF, 0, 0]))]), masts);
  many(merge(cells.map(([x, y]) => P(new T.CircleGeometry(0.23, 12), '#ffffff', [x, y, 0.25]))), masts, new T.MeshBasicMaterial({ color: new T.Color('#fff4dc').multiplyScalar(night ? 2.2 : 1.1) }), false); if (night) for (const [x, , z] of masts) glows.push([x, floor + 15.2, z + 0.7, 9, '#fff0cc']);
  let beams = null; if (night) { const cone = new T.CylinderGeometry(3.4, 0.3, 60, 20, 1, true).translate(0, 30, 0);
    const list = []; for (let i = 0; i < 6; i++) list.push([10 + i * (L - 10) / 5, floor, -27 - (i % 2) * 8]); beams = many(cone, list.map((l, i) => [...l, 0, 1, ['#8fd0ff', '#ff9ad0', '#ffe0a0'][i % 3]]), new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, vertexShader: 'varying vec3 n,e,c;varying float h;void main(){h=position.y/60.;c=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*mat3(instanceMatrix)*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,e,c;varying float h;void main(){float k=max(dot(normalize(n),normalize(e)),0.);gl_FragColor=vec4(c*k*k*k*pow(1.-h,1.6)*.38,1.);\n#include <colorspace_fragment>\n}' }), false); beams.receiveShadow = false; beams.list = list; }
  // --- the big screen
  const screens = [], bill = posters(ads), lit = night ? 1.2 : 0.95;
  {
    const where = id === 'city' ? [[62, floor, -8.6, 0.1]] : [[at[0] + WIDE / 2 + 9, floor, FRONT - 6.4, 0.12], [at[1] - WIDE / 2 - 9, floor, FRONT - 6.4, 0.12]];
    many(merge([P(box(10.6, 5.6, 0.7, 0.1, 1), '#1a1d23', [0, 9.2, 0]), ...[-3.6, 3.6].flatMap(x => [beam([x, 0, 0], [x, 6.6, 0], 0.3, steel), beam([x, 0, -2.4], [x, 7.6, -0.3], 0.18, steel)])]), where);
    where.forEach((w, i) => { const map = bill.clone(); map.repeat.set(0.5, 1 / 3); map.needsUpdate = true; screens.push({ map, i: i * 3 }); many(new T.PlaneGeometry(10, 5).translate(0, 9.2, 0.37), [w], new T.MeshBasicMaterial({ map, color: new T.Color(lit, lit, lit) }), false); });
  }
  // --- billboards between the grandstands, on legs tall enough to be seen from the road, and never right behind a checkpoint
  { const posts = [], faces = []; for (let at0 = 58, k = 0; at0 < L - 40; at0 += 62) { const gate = track.cps.find(c => at0 - c.x > -7 && at0 - c.x < 26), x = gate ? gate.x - 14 : at0; if (at.some(s => Math.abs(s - x) < WIDE / 2 + 18) || id === 'city' && Math.abs(x - 62) < 20) continue; const y = Math.max(floor + 6.8, track.zAt(x).y + 2.2), z = Math.min(id === 'city' ? -9.4 : -12.5, Math.min(...[-9, -4, 0, 4, 9].map(d => track.zAt(x + d).z)) - 7.5), a = -0.5, q = new T.PlaneGeometry(11, 5.5), uv = q.attributes.uv, [u, v] = spot(k++ % SIX);
      for (let i = 0; i < 4; i++) uv.setXY(i, u + uv.getX(i) / 2, v + uv.getY(i) / 3); faces.push(q.rotateY(a).translate(x + Math.sin(a) * 0.26, y, z + Math.cos(a) * 0.26)); const deep = y - floor; posts.push(P(box(11.5, 6, 0.4, 0.05, 1), '#1a1d23', [x, y, z], [0, a, 0]), ...[-3.4, 3.4].map(o => { const px = x + Math.cos(a) * o - Math.sin(a) * 0.4, pz = z - Math.sin(a) * o - Math.cos(a) * 0.4; return beam([px, floor, pz], [px, floor + deep, pz], 0.4, steel); })); }
    if (faces.length) { const m = new T.Mesh(T.mergeGeometries(faces), new T.MeshBasicMaterial({ map: bill, color: new T.Color(lit, lit, lit) })), p = new T.Mesh(merge(posts), mat); p.castShadow = true; g.add(m, p); } else bill.dispose(); }
  if (glows.length) g.add(halos(glows));
  const X = new T.Quaternion(), E = new T.Euler(), one = new T.Vector3(1, 1, 1);
  return { group: g, folk, detail(k) { for (const m of thin) m.count = Math.ceil(m.all * [0.35, 0.7, 1][k]); }, update(t) { for (const s of screens) { const k = (s.i + Math.floor(t / 5)) % SIX; if (k !== s.at) { s.at = k; s.map.offset.set(...spot(k)); } } if (!beams) return; beams.list.forEach((l, i) => beams.setMatrixAt(i, M.compose(new T.Vector3(...l), X.setFromEuler(E.set(-0.15 + Math.sin(t * 0.35 + i * 2) * 0.22, 0, Math.sin(t * 0.5 + i * 1.7) * 0.42)), one))); beams.instanceMatrix.needsUpdate = true; } };
}
