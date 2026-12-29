// Two things that belong to a few holes only: the tiles of a cracking floor, and the circle of light where the giant looks.
import * as T from './vendor/three.js';
import { paint } from './light.js';
import { Batch } from './props.js';
import { heightOn } from './course.js';
import { eyeAt } from './sim.js';

const V = (x, y, h) => new T.Vector3(x, h, -y), O = new T.Object3D(), ink = new T.Color(), HIDE = new T.Matrix4().makeScale(0, 0, 0);
const picture = (px, draw) => { const v = document.createElement('canvas'); v.width = v.height = px; const c = v.getContext('2d'); c.scale(px / 2, px / 2); c.translate(1, 1); draw(c); const t = new T.CanvasTexture(v); t.colorSpace = T.SRGBColorSpace; return t; };
// Planks, biscuits, ice, floorboards, panels, eggshell and jigsaw pieces: the top, and the edge below it.
const STUFF = [['#e2b06c', '#9c6a35'], ['#e6b070', '#a86a34'], ['#d6f1ff', '#7fbfe6'], ['#a98a6d', '#5f4636'], ['#c9d1ea', '#6f7899'], ['#fff4dc', '#c9ab7c'], ['#ff9a5a', '#b8562a'], ['#d9d3c4', '#8f8a80'], ['#7a4526', '#4a2814'], ['#c4f0ff', '#6fb8d8']], LIT = '#8dff9b';

// Every tile looks the same until a ball has been on it: then it shines, or it is gone.
export function tiles(C) {
  const list = C.floors.filter(f => f.tile !== undefined).sort((a, b) => a.tile - b.tile); if (!list.length) return null;
  const [top, edge] = STUFF[C.course], g = new T.Group(), B = new Batch(), crack = (...p) => { for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.add(new T.BoxGeometry(l + 0.03, 0.012, 0.035), edge, (a[0] + b[0]) / 2, 0.002, (a[1] + b[1]) / 2, { ry: Math.atan2(b[1] - a[1], b[0] - a[0]) }); } };
  B.add(new T.BoxGeometry(0.93, 0.1, 0.93), top, 0, -0.05, 0).add(new T.BoxGeometry(0.86, 0.24, 0.86), edge, 0, -0.2, 0); crack([-0.46, 0.2], [-0.2, 0.1], [-0.08, 0.26], [0.1, 0.2]); crack([0.46, -0.24], [0.22, -0.12], [0.08, -0.26]); crack([0.22, -0.12], [0.2, 0.02]);
  const m = new T.InstancedMesh(B.mesh().geometry, paint(), list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m);
  const star = picture(96, c => { c.fillStyle = 'rgba(70,214,96,.86)'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 0.12; c.beginPath(); c.roundRect(-0.86, -0.86, 1.72, 1.72, 0.24); c.fill(); c.stroke(); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(-0.32, 0.02); c.lineTo(-0.08, 0.28); c.lineTo(0.36, -0.26); c.stroke(); });
  const flat = new T.PlaneGeometry(0.9, 0.9); flat.rotateX(-Math.PI / 2); const sign = new T.InstancedMesh(flat, new T.MeshBasicMaterial({ map: star, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), list.length); sign.frustumCulled = false; g.add(sign);
  const at = list.map(f => { const x = f.p.reduce((t, q) => t + q[0], 0) / 4, y = f.p.reduce((t, q) => t + q[1], 0) / 4, dx = f.p[1][0] - f.p[0][0], dy = f.p[1][1] - f.p[0][1]; return { x, y, h: heightOn(f, x, y), size: Math.hypot(dx, dy), ry: Math.atan2(dy, dx), was: 0, t: 9 }; }); let first = true;
  return { group: g, tick(S, dt) {
    at.forEach((q, i) => {
      const bit = 1 << i, now = S.broken & bit ? 2 : S.lit & bit ? 1 : 0; if (now !== q.was) { q.was = now; q.t = first ? 9 : 0; } q.t += dt;
      const fall = now === 2 ? q.t : 0, pop = now === 1 && q.t < 0.35 ? Math.sin(q.t / 0.35 * Math.PI) * 0.12 : 0;
      if (fall > 1.3) { m.setMatrixAt(i, HIDE); sign.setMatrixAt(i, HIDE); return; }
      O.position.copy(V(q.x, q.y, q.h + pop - fall * fall * 7)); O.rotation.set(fall * (i % 2 ? 1.6 : -1.2), q.ry, fall * (i % 3 - 1) * 1.4, 'YXZ'); O.scale.set(q.size, 1, q.size); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, ink.set(now === 1 ? LIT : '#ffffff')); sign.setMatrixAt(i, now === 1 ? O.matrix : HIDE);
    });
    first = false; m.instanceMatrix.needsUpdate = sign.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  } };
}

// The giant's light: a bright circle on the floor, and a beam from its eyes. from: where the eyes are.
let spot = null;
export function gaze(C, from) {
  if (!C.eyes.length) return null; const g = new T.Group(), N = 26;
  spot ||= picture(256, c => { const r = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.96); r.addColorStop(0, 'rgba(255,250,190,.28)'); r.addColorStop(0.7, 'rgba(255,240,140,.5)'); r.addColorStop(1, 'rgba(255,214,60,.78)'); c.fillStyle = r; c.beginPath(); c.arc(0, 0, 0.95, 0, 7); c.fill(); c.lineWidth = 0.06; c.strokeStyle = '#ff5c4d'; c.setLineDash([0.199, 0.1]); c.beginPath(); c.arc(0, 0, 0.94, 0, 7); c.stroke(); });
  const list = C.eyes.map(e => {
    const h = C.floorAt(e.x, e.y), disc = new T.Mesh(new T.PlaneGeometry(2 * e.r, 2 * e.r), new T.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); disc.rotation.x = -Math.PI / 2; g.add(disc);
    const geo = new T.BufferGeometry(), p = new T.BufferAttribute(new Float32Array(N * 9), 3); p.setUsage(T.DynamicDrawUsage); geo.setAttribute('position', p); const beam = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide })); beam.frustumCulled = false; if (from) g.add(beam); return { e, h, disc, beam, p };
  });
  return { group: g, hit: -9, eye: list[0].e, tick(t, time) {
    for (const q of list) {
      const [x, y] = eyeAt(q.e, t), red = time - this.hit < 0.5; q.disc.position.copy(V(x, y, q.h + 0.03)); q.disc.rotation.z = time * 0.5; q.disc.material.color.set(red ? '#ff8a6b' : '#ffffff'); if (!from) continue;
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, r = q.e.r * 0.97; q.p.setXYZ(i * 3, from.x, from.y, from.z); q.p.setXYZ(i * 3 + 1, x + Math.cos(a) * r, q.h + 0.03, -y - Math.sin(a) * r); q.p.setXYZ(i * 3 + 2, x + Math.cos(b) * r, q.h + 0.03, -y - Math.sin(b) * r); } q.p.needsUpdate = true;
    }
  } };
}
