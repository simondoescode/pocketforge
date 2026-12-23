// The show round the track: grandstands with a cheering crowd, flags, hoardings, a start arch, floodlights and a big screen.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, slab, picture } from './shapes.js';
import { hash, wind, halos } from './nature.js';

const HALF = Math.PI / 2, FRONT = -8.8, ROWS = 6, WIDE = 22;
const beam = (a, b, t, c) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), m = A.clone().add(B).multiplyScalar(0.5), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())); return P(box(t, l, t, 0.01, 1), c, [m.x, m.y, m.z], [e.x, e.y, e.z]); };
// Where the grandstands go: by the start, half way, and at the finish. None in the city, where people line the pavement instead.
export const stands = (id, track) => id === 'city' ? [] : [24, track.finish.x * 0.52, track.finish.x - 7];
export const clear = (id, track) => { const s = stands(id, track); return (x, z) => z > -6 || z < -19 || !s.some(q => Math.abs(x - q) < WIDE / 2 + 3); };

const write = (c, s, x, y, size, colour, max) => { c.font = `${size}px Titan,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = colour; c.fillText(s, x, y, max); };
// Six hoardings on one picture, each four times as wide as it is tall.
const BOARDS = 6;
const boards = () => picture(512, 768, (c, w) => {
  const row = (i, bg, f) => { c.save(); c.translate(0, i * 128); c.beginPath(); c.rect(0, 0, w, 128); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, w, 128); f(); c.fillStyle = '#ffffff30'; c.fillRect(0, 0, w, 10); c.fillStyle = '#0004'; c.fillRect(0, 118, w, 10); c.restore(); };
  row(0, '#d92a1f', () => { c.fillStyle = '#ffffff22'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 70, 0); c.lineTo(i * 70 + 30, 0); c.lineTo(i * 70 - 40, 128); c.lineTo(i * 70 - 70, 128); c.fill(); } write(c, 'VROOM ROOM', w / 2, 68, 76, '#fff', 480); });
  row(1, '#15181f', () => { for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#ffb91f' : '#ff7a1a'; c.beginPath(); c.moveTo(i * 76, 18); c.lineTo(i * 76 + 34, 18); c.lineTo(i * 76 + 74, 64); c.lineTo(i * 76 + 34, 110); c.lineTo(i * 76, 110); c.lineTo(i * 76 + 40, 64); c.fill(); } });
  row(2, '#ffc81f', () => write(c, 'BIG AIR!', w / 2, 68, 88, '#1a1d25', 480));
  row(3, '#f4f5f7', () => { c.fillStyle = '#15181f'; for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2) c.fillRect(x * 32, y * 32, 32, 32); });
  row(4, '#1668d8', () => write(c, 'GO! GO! GO!', w / 2, 68, 76, '#fff', 480));
  row(5, '#12a06a', () => write(c, 'LOOP THE LOOP', w / 2, 68, 66, '#fff', 480));
});
const pick = (g, i, x0 = 0, x1 = 1) => { const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, x0 + (x1 - x0) * u.getX(k), 1 - (i + 1 - u.getY(k)) / BOARDS); return g; };
// Make a material's shape move with time, by a line of shader that changes `transformed`.
const moving = (mat, line) => { mat.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${line}`); }; mat.customProgramCacheKey = () => line; return mat; };

export function dress(id, track, R, floor, mat) {
  const g = new T.Group(), at = stands(id, track), M = new T.Matrix4(), Q = new T.Quaternion(), U = new T.Vector3(0, 1, 0), C = new T.Color(), night = !!R.night, glows = [], thin = [], main = new T.Color(R.paint), L = track.finish.x;
  const many = (geo, list, m = mat, cast = true) => { if (!list.length) { geo.dispose(); return null; } const im = new T.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, a = 0, s = 1, c = '#ffffff'], i) => { im.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(U, a), new T.Vector3(s, s, s))); im.setColorAt(i, C.set(c)); }); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
  const art = boards(), print = new T.MeshStandardMaterial({ map: art, roughness: 0.45, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: art, emissiveIntensity: night ? 0.55 : 0.06 });
  // --- grandstands
  const steel = '#aeb6be', o = []; for (let r = 0; r < ROWS; r++) { const y = 1.6 + r * 0.82, z = -r * 1.02; o.push(P(box(WIDE, 0.16, 1.02, 0.02, 1), '#c9ced3', [0, y, z]), P(box(WIDE, 0.68, 0.06, 0.01, 1), '#7c848d', [0, y - 0.42, z + 0.48]), P(box(WIDE - 0.5, 0.14, 0.4, 0.03, 1), r % 2 ? R.paint : '#f1f3f5', [0, y + 0.4, z - 0.22])); }
  for (let x = -WIDE / 2; x <= WIDE / 2 + 0.1; x += WIDE / 5) { o.push(beam([x, 0, 0.3], [x, 1.5, 0.3], 0.14, steel), beam([x, 0, -5.4], [x, 9.6, -5.4], 0.2, steel), beam([x, 9.6, -5.4], [x, 10.2, 1.2], 0.18, steel), beam([x, 7, -5.4], [x, 9.95, -1.6], 0.12, steel), beam([x, 0, 0.3], [x, 5.4, -5.3], 0.12, steel)); }
  for (let i = 0; i < 11; i++) o.push(P(box(WIDE / 11, 0.1, 7.2, 0.02, 1), i % 2 ? '#f4f5f7' : R.paint, [-WIDE / 2 + (i + 0.5) * WIDE / 11, 10.05, -2.1], [-0.09, 0, 0]));
  o.push(P(box(WIDE + 0.4, 0.5, 0.12, 0.02, 1), R.paint, [0, 10.25, 1.52])); many(merge(o), at.map(x => [x, floor, FRONT]));
  const sign = []; for (let i = 0; i < 4; i++) sign.push(pick(new T.PlaneGeometry(5.4, 1.35), [0, 1, 2, 4][i]).translate((i - 1.5) * 5.45, 0.82, 0.58)); many(T.mergeGeometries(sign), at.map(x => [x, floor, FRONT]), print, false);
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
  // --- hoardings on the far rail
  const sheets = [], stiff = []; let last = -9, n = 0;
  for (const run of track.runs) for (let i = 4; i < run.length - 4; i++) { const p = run[i]; if (p.kind === 'loop' || p.x - last < 5.2 || Math.abs(p.a) > 0.16 || Math.abs(run[i - 3].a - p.a) > 0.05 || Math.abs((run[i + 3].a) - p.a) > 0.05 || track.loops.some(l => Math.abs(l.cx - p.x) < l.r + 4)) continue; last = p.x; const q = pick(new T.PlaneGeometry(3.6, 0.9), n++ % BOARDS); q.rotateZ(p.a).rotateY(-p.yaw).translate(p.x, p.y + 0.82, p.z - 1.74); sheets.push(q); const b = P(box(3.7, 1, 0.06, 0.01, 1), '#20242b'); b.rotateZ(p.a).rotateY(-p.yaw).translate(p.x, p.y + 0.82, p.z - 1.79); stiff.push(b); }
  if (sheets.length) { const a = new T.Mesh(T.mergeGeometries(sheets), print), b = new T.Mesh(merge(stiff), mat); b.castShadow = true; g.add(a, b); }
  // --- the blow-up start arch
  { const x = 12.5, r = track.zAt(x), R0 = 3.1, h = r.y + 1.7 - floor, ribs = [], mainC = '#' + main.getHexString(), cols = [mainC, '#ffffff']; for (let i = 0; i < 12; i++) ribs.push(P(new T.TorusGeometry(R0, 0.4, 14, 6, Math.PI / 12), cols[i % 2], [0, h, 0], [0, HALF, 0]).applyMatrix4(new T.Matrix4().makeTranslation(0, h, 0).multiply(new T.Matrix4().makeRotationX(-i * Math.PI / 12)).multiply(new T.Matrix4().makeTranslation(0, -h, 0)))); const legs = Math.round(h / 1.4); for (let i = 0; i < legs; i++) for (const k of [1, -1]) ribs.push(P(tube(0.4, 0.4, h / legs, 18), cols[(i + (legs % 2)) % 2], [0, (i + 0.5) * h / legs, k * R0]));
    for (const k of [1, -1]) ribs.push(P(box(1.3, 0.4, 1.3, 0.1), '#2a2e35', [0, 0.2, k * R0])); const m = new T.Mesh(merge(ribs), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, envMapIntensity: 1.2 })); m.position.set(x, floor, r.z); m.rotation.y = -r.yaw; m.castShadow = true; g.add(m);
    const s = new T.Mesh(pick(new T.PlaneGeometry(4, 1), 0), print); s.position.set(x - 0.5, floor + h + R0 - 0.1, r.z); s.rotation.y = -HALF; g.add(s); }
  // --- floodlights, and searchlights after dark
  const masts = []; for (const x of id === 'city' ? [30, L * 0.5, L - 8] : at.flatMap(s => [s - WIDE / 2 - 1.4, s + WIDE / 2 + 1.4])) masts.push([x, floor, id === 'city' ? -8.4 : FRONT - 5.6]);
  const cells = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) cells.push([-1.05 + i * 0.7, 14.6 + j * 0.62]);
  many(merge([beam([-0.35, 0, 0], [-0.18, 14, 0], 0.13, steel), beam([0.35, 0, 0], [0.18, 14, 0], 0.13, steel), ...Array.from({ length: 9 }, (_, i) => beam([i % 2 ? 0.32 : -0.32, i * 1.5, 0], [i % 2 ? -0.3 : 0.3, i * 1.5 + 1.5, 0], 0.07, steel)), P(box(3, 2, 0.16, 0.04, 1), '#2b3037', [0, 15.2, 0]), ...cells.map(([x, y]) => P(tube(0.27, 0.2, 0.16, 12), '#8d949c', [x, y, 0.16], [HALF, 0, 0]))]), masts);
  many(merge(cells.map(([x, y]) => P(new T.CircleGeometry(0.23, 12), '#ffffff', [x, y, 0.25]))), masts, new T.MeshBasicMaterial({ color: new T.Color('#fff4dc').multiplyScalar(night ? 2.2 : 1.1) }), false); if (night) for (const [x, , z] of masts) glows.push([x, floor + 15.2, z + 0.7, 9, '#fff0cc']);
  let beams = null; if (night) { const cone = new T.CylinderGeometry(3.4, 0.3, 60, 20, 1, true).translate(0, 30, 0);
    const list = []; for (let i = 0; i < 6; i++) list.push([10 + i * (L - 10) / 5, floor, -27 - (i % 2) * 8]); beams = many(cone, list.map((l, i) => [...l, 0, 1, ['#8fd0ff', '#ff9ad0', '#ffe0a0'][i % 3]]), new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, vertexShader: 'varying vec3 n,e,c;varying float h;void main(){h=position.y/60.;c=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*mat3(instanceMatrix)*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,e,c;varying float h;void main(){float k=max(dot(normalize(n),normalize(e)),0.);gl_FragColor=vec4(c*k*k*k*pow(1.-h,1.6)*.38,1.);\n#include <colorspace_fragment>\n}' }), false); beams.receiveShadow = false; beams.list = list; }
  // --- the big screen
  { const face = picture(512, 256, (c, w, h) => { const k = c.createLinearGradient(0, 0, w, h); k.addColorStop(0, '#ff7a1a'); k.addColorStop(1, '#d9143c'); c.fillStyle = k; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff1c'; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(w / 2, h * 0.6); c.arc(w / 2, h * 0.6, 420, i * 0.5236, i * 0.5236 + 0.2618); c.fill(); } write(c, 'VROOM', w / 2 + 5, 93, 118, '#5a0a1e', 470); write(c, 'VROOM', w / 2, 86, 118, '#fff', 470); write(c, 'ROOM', w / 2 + 5, 193, 104, '#5a0a1e', 470); write(c, 'ROOM', w / 2, 187, 104, '#ffd23f', 470); c.fillStyle = '#0002'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1); });
    const where = id === 'city' ? [[62, floor, -8.6, 0.1]] : [[at[0] + WIDE / 2 + 9, floor, FRONT - 6.4, 0.12], [at[2] - WIDE / 2 - 9, floor, FRONT - 6.4, 0.12]];
    many(merge([P(box(10.6, 5.6, 0.7, 0.1, 1), '#1a1d23', [0, 9.2, 0]), ...[-3.6, 3.6].flatMap(x => [beam([x, 0, 0], [x, 6.6, 0], 0.3, steel), beam([x, 0, -2.4], [x, 7.6, -0.3], 0.18, steel)])]), where); many(new T.PlaneGeometry(10, 5).translate(0, 9.2, 0.37), where, new T.MeshBasicMaterial({ map: face, color: new T.Color(night ? 1.25 : 0.95, night ? 1.25 : 0.95, night ? 1.25 : 0.95) }), false); }
  if (glows.length) g.add(halos(glows));
  const X = new T.Quaternion(), E = new T.Euler(), one = new T.Vector3(1, 1, 1);
  return { group: g, detail(k) { for (const m of thin) m.count = Math.ceil(m.all * [0.35, 0.7, 1][k]); }, update(t) { if (!beams) return; beams.list.forEach((l, i) => beams.setMatrixAt(i, M.compose(new T.Vector3(...l), X.setFromEuler(E.set(-0.15 + Math.sin(t * 0.35 + i * 2) * 0.22, 0, Math.sin(t * 0.5 + i * 1.7) * 0.42)), one))); beams.instanceMatrix.needsUpdate = true; } };
}
