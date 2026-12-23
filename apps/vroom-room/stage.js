// Turns a built track into something to look at: the road, everything on it, and the room round it.
import * as T from './vendor/three.js';
import { part as P, merge, box, ball, tube, ring, slab, star } from './shapes.js';
import { FLOOR } from './levels.js';
import { ROOMS, furnish } from './rooms.js';
import { swingAt } from './physics.js';
import { TOY } from './cars.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color(), A = V(), S = V();
const ROPE = 15;
const SECTION = [[-1.62, -0.24, 0], [-1.62, 0.32, 1], [-1.42, 0.32, 0], [-1.42, 0, 0], [-0.22, 0, 2], [0.22, 0, 0], [1.42, 0, 0], [1.42, 0.32, 1], [1.62, 0.32, 0], [1.62, -0.24, 0]];
const COLOURS = ['#ff5148', '#ffd23f', '#5cd67a', '#5cb8f2', '#ff8fc4', '#ffffff'];

function roadMesh(run, colours) {
  const n = run.length, m = SECTION.length, pos = [], nor = [], col = [], idx = [], cs = colours.map(c => new T.Color(c));
  const frame = run.map((p, i) => {
    const a = run[Math.max(0, i - 1)], b = run[Math.min(n - 1, i + 1)], t = V(b.x - a.x, b.y - a.y, b.z - a.z).normalize(), side = V(-p.yaw, 0, 1).normalize();
    const up = side.clone().cross(t).normalize(); return { p, side, up };
  });
  for (let e = 0; e < m; e++) {
    const [s0, u0, c] = SECTION[e], [s1, u1] = SECTION[(e + 1) % m], l = Math.hypot(s1 - s0, u1 - u0), ns = -(u1 - u0) / l, nu = (s1 - s0) / l, k = cs[c], from = pos.length / 3;
    frame.forEach(({ p, side, up }, i) => {
      for (const [s, u] of [[s0, u0], [s1, u1]]) { pos.push(p.x + side.x * s + up.x * u, p.y + up.y * u + side.y * s, p.z + side.z * s + up.z * u); nor.push(side.x * ns + up.x * nu, side.y * ns + up.y * nu, side.z * ns + up.z * nu); col.push(k.r, k.g, k.b); }
      if (i) { const a = from + i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
  }
  for (const [i, dir] of [[0, -1], [n - 1, 1]]) {                                // close the ends
    const { p, side, up } = frame[i], from = pos.length / 3, t = side.clone().cross(up).multiplyScalar(-dir);
    for (const [s0, s1, u1] of [[-1.62, 1.62, 0], [-1.62, -1.42, 0.32], [1.42, 1.62, 0.32]]) {
      const b = pos.length / 3;
      for (const [s, u] of [[s0, -0.24], [s1, -0.24], [s1, u1], [s0, u1]]) { pos.push(p.x + side.x * s + up.x * u, p.y + up.y * u, p.z + side.z * s + up.z * u); nor.push(-t.x, -t.y, -t.z); col.push(cs[1].r, cs[1].g, cs[1].b); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2);
    }
  }
  const g = new T.BufferGeometry(), f = (k, a) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3));
  f('position', pos); f('normal', nor); f('color', col); g.setIndex(idx);
  return g;
}
const pinShape = () => merge([P(tube(0.2, 0.3, 0.9, 14), '#fff', [0, -0.1, 0]), P(ball(0.3, 14), '#fff', [0, -0.45, 0], [0, 0, 0], [1, 0.6, 1]), P(tube(0.17, 0.17, 0.12, 14), '#ff5148', [0, 0.32, 0]), P(ball(0.21, 14), '#fff', [0, 0.55, 0])]);

export class Stage {
  constructor(scene, track, room) {
    this.track = track; this.scene = scene; this.group = new T.Group(); this.R = ROOMS[room]; scene.add(this.group);
    const add = (geo, mat = TOY, cast = true, recv = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; this.group.add(m); return m; };
    this.room = furnish(room, track, TOY, FLOOR); this.group.add(this.room.group);
    this.roadMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, side: T.DoubleSide });
    for (const run of track.runs) add(roadMesh(run, this.R.track), this.roadMat);
    const facing = (m, x, y, z, yaw) => { m.position.set(x, y, z); m.rotation.y = -yaw; return m; };

    // Boost arrows, which light up one after another.
    this.arrowMat = [0, 1, 2].map(() => new T.MeshBasicMaterial({ color: '#fff35c' }));
    const plate = P(box(3, 0.04, 2.5, 0.01), '#2453c9'), arrow = slab([[-0.4, -0.95], [0.05, -0.95], [0.62, 0], [0.05, 0.95], [-0.4, 0.95], [0.12, 0]], 0.05, 0.05, 0.015).rotateX(-Math.PI / 2);
    for (const b of track.boosts) { const c = (b.a + b.b) / 2, r = track.zAt(c), g = facing(new T.Group(), c, r.y + 0.03, r.z, r.yaw), p = new T.Mesh(plate, TOY); p.receiveShadow = true; g.add(p); this.arrowMat.forEach((m, i) => { const a = new T.Mesh(arrow, m); a.position.set(-0.95 + i * 0.95, 0.05, 0); g.add(a); }); this.group.add(g); }
    // Bouncers.
    this.pads = track.rail.filter((p, i, l) => p.kind === 'bounce' && l[i + 1]?.kind === 'bounce' && l[i - 1]?.kind !== 'bounce').map(p => {
      const [a, b] = this.R.bouncer, r = track.zAt(p.x + 2), m = add(merge([P(tube(2.05, 1.7, 0.7, 28), a, [0, -0.32, 0]), P(ring(2.02, 0.16, 32), b, [0, 0.03, 0], [Math.PI / 2, 0, 0]), ...[1.45, 0.8].map((q, i) => P(tube(q, q, 0.05 + i * 0.02, 28), i ? a : b, [0, 0.04, 0])), P(tube(0.35, 0.35, 0.1, 20), b, [0, 0.04, 0])]));
      m.position.set(p.x + 2 - 0.2, r.y + 0.02, r.z); m.squash = 0; return m;
    });
    // Stars.
    this.starMat = new T.MeshStandardMaterial({ color: '#ffc81f', roughness: 0.25, emissive: '#ff9d00', emissiveIntensity: 0.45 });
    this.stars = track.stars.map(s => ({ ...s, got: 0 }));
    this.starMesh = new T.InstancedMesh(star(0.52, 0.24, 0.07), this.starMat, Math.max(1, this.stars.length)); this.starMesh.frustumCulled = false; this.starMesh.castShadow = true; this.group.add(this.starMesh);
    // Hidden key.
    if (track.key) { this.key = add(merge([P(ring(0.42, 0.13), '#fff', [0, 0.45, 0]), P(box(0.2, 1.1, 0.2, 0.05), '#fff', [0, -0.45, 0]), P(box(0.4, 0.17, 0.2, 0.04), '#fff', [0.22, -0.85, 0]), P(box(0.32, 0.17, 0.2, 0.04), '#fff', [0.2, -0.55, 0])]), new T.MeshStandardMaterial({ color: '#7ff0ff', emissive: '#19b9e6', emissiveIntensity: 0.6, roughness: 0.2 })); this.key.position.set(track.key.x, track.key.y, track.key.z); }
    // Things to smash.
    this.bits = []; const blocks = [], pins = [];
    track.smash.forEach((s, id) => {
      const put = (list, dx, y, dz, big = 1) => { const r = track.zAt(s.x + dx), b = { id, home: V(s.x + dx, r.y + y, r.z + dz), p: V(), v: V(), r: V(), w: V(), on: false, size: big, list, i: list.length, tint: COLOURS[(list.length * 7 + (y * 3 | 0)) % 5] }; list.push(b); this.bits.push(b); };
      if (s.kind === 'pins') for (let row = 0; row < 3; row++) for (let i = 0; i <= row; i++) put(pins, row * 0.62, 0.62, (i - row / 2) * 0.8);
      else if (s.kind === 'wall') for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) put(blocks, 0, 0.42 + y * 0.8, (z - 1) * 0.82);
      else for (let y = 0; y < 5; y++) for (let x = 0; x < 2; x++) for (let z = 0; z < 3; z++) put(blocks, x * 0.84, 0.42 + y * 0.8, (z - 1) * 0.82);
    });
    const heap = (list, geo) => { if (!list.length) return null; const m = new T.InstancedMesh(geo, TOY, list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); list.forEach(b => { b.mesh = m; if (list === blocks) m.setColorAt(b.i, C.set(b.tint)); else m.setColorAt(b.i, C.set('#fff')); }); return m; };
    heap(blocks, P(box(0.78, 0.78, 0.8, 0.1), '#fff')); heap(pins, pinShape());
    this.resetBits();
    // Swinging balls.
    const bobShape = merge([P(ball(1.05, 22), '#ff5148', [0, 0, 0]), P(tube(1.07, 1.07, 0.4, 26), '#fff', [0, 0, 0]), P(tube(0.3, 0.3, 0.4), '#ffd84a', [0, 1.1, 0]), P(tube(0.07, 0.07, ROPE, 6), '#fff3d6', [0, ROPE / 2 + 1, 0])]);
    this.swings = track.swings.map(s => { const g = new T.Group(), m = new T.Mesh(bobShape, TOY); m.position.y = -ROPE; m.castShadow = true; g.add(m); g.position.set(s.x, s.y + ROPE + 1.25, s.z); this.group.add(g); return { ...s, g }; });
    // Checkpoint flags and the finish.
    this.flags = track.cps.slice(1).map(c => { const r = track.zAt(c.x), g = facing(new T.Group(), c.x, r.y, r.z, r.yaw); g.cloths = [1.75, -1.75].map(z => { g.add(new T.Mesh(P(tube(0.07, 0.07, 2.6, 8), '#fff', [0, 1.1, z]), TOY)); const f = new T.Mesh(slab([[0, 0], [1, 0.36], [0, 0.72]], 0.08, 0.05, 0.02), new T.MeshStandardMaterial({ color: '#ff9d2e', roughness: 0.5 })); f.position.set(0.05, 1.6, z); g.add(f); return f; }); this.group.add(g); return g; });
    const f = track.finish, checks = [];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) checks.push(P(box(0.24, 0.5, 0.5, 0.01), (i + j) % 2 ? '#fff' : '#22252e', [0, 4 + j * 0.5, -2.25 + i * 0.5]));
    facing(add(merge([...checks, ...[2.35, -2.35].flatMap(z => [P(tube(0.2, 0.2, 6.4, 14), '#ffd23f', [0, 2.4, z]), P(ball(0.38, 14), '#ff5148', [0, 5.8, z])]), P(box(0.5, 0.2, 5.4, 0.08), '#ffd23f', [0, 5.45, 0]), P(box(0.5, 0.2, 5.4, 0.08), '#ffd23f', [0, 3.65, 0])])), f.x, f.y, f.z, f.yaw);
    // Confetti and dust share one pool each.
    this.pool = { chip: this.makePool(box(0.24, 0.24, 0.06, 0.02), 220, new T.MeshBasicMaterial()), puff: this.makePool(ball(0.3, 8), 70, new T.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false })) };
    this.drawStars(0);
  }
  makePool(geo, n, mat) { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.setColorAt(i, C.set('#fff')); } this.group.add(m); return { m, n, at: 0, live: Array.from({ length: n }, () => ({ t: 0 })) }; }
  emit(kind, x, y, z, count, o = {}) {
    const p = this.pool[kind], { spread = 5, up = 5, vx = 0, life = 1, tint, size = 1, area = 0 } = o, r = () => Math.random() - 0.5;
    for (let i = 0; i < count; i++) {
      const k = p.at = (p.at + 1) % p.n;
      Object.assign(p.live[k], { t: life * (0.6 + Math.random() * 0.6), life, x: x + r() * area, y: y + r() * area * 0.4, z: z + r() * area, vx: vx + r() * spread * 2, vy: up * (0.4 + Math.random()), vz: r() * spread * 2, s: size * (0.6 + Math.random() * 0.7), a: Math.random() * 6, g: kind === 'chip' ? 9 : -1 });
      p.m.setColorAt(k, C.set(tint || COLOURS[Math.floor(Math.random() * COLOURS.length)]));
    }
    p.m.instanceColor.needsUpdate = true;
  }
  drawPool(p, dt) {
    let any = false;
    p.live.forEach((b, i) => {
      if (b.t <= 0) return; any = true; b.t -= dt;
      b.vy -= b.g * dt; b.vx *= 1 - dt * 1.6; b.vz *= 1 - dt * 1.6; if (b.g > 0 && b.vy < -3.4) b.vy = -3.4;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += dt * 7;
      const k = b.t <= 0 ? 0 : b.g > 0 ? b.s * Math.min(1, b.t * 4) : b.s * (1.6 - b.t / b.life) * Math.min(1, b.t * 5);
      p.m.setMatrixAt(i, M.compose(A.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.a, b.a * 0.7, i)), S.setScalar(k)));
    });
    if (any) p.m.instanceMatrix.needsUpdate = true;
  }
  resetBits() {
    this.smashed = new Set();
    for (const b of this.bits) { b.on = false; b.p.copy(b.home); b.v.set(0, 0, 0); b.r.set(0, 0, 0); this.drawBit(b); }
  }
  drawBit(b) { b.mesh.setMatrixAt(b.i, M.compose(b.p, Q.setFromEuler(E.set(b.r.x, b.r.y, b.r.z)), S.setScalar(b.size))); b.mesh.instanceMatrix.needsUpdate = true; }
  smash(id, vx) {
    this.smashed.add(id); const r = () => Math.random() - 0.5;
    for (const b of this.bits) if (b.id === id) { b.on = true; b.v.set(vx * (0.45 + Math.random() * 0.75), 4 + Math.random() * 7, (r() + Math.sign(b.home.z - this.track.zAt(b.home.x).z || r()) * 0.6) * 9); b.w.set(r() * 14, r() * 14, r() * 14); }
  }
  collect(i) { const s = this.stars[i]; s.got = 1; this.emit('chip', s.x, s.y, s.z, 7, { spread: 3, up: 3, tint: '#ffd84a', life: 0.6, size: 0.7 }); }
  reset() { this.resetBits(); for (const s of this.stars) s.got = 0; if (this.key) this.key.visible = true; }
  drawStars(t) {
    this.stars.forEach((s, i) => { const k = s.got ? 0 : 1; this.starMesh.setMatrixAt(i, M.compose(A.set(s.x, s.y + Math.sin(t * 3 + i * 0.6) * 0.08, s.z), Q.setFromEuler(E.set(0, Math.sin(t * 2.4 + i * 0.5) * 0.9, 0)), S.setScalar(k))); });
    this.starMesh.instanceMatrix.needsUpdate = true;
  }
  update(dt, t, clock) {
    this.drawStars(t); this.room.update(t);
    this.arrowMat.forEach((m, i) => m.color.set((Math.floor(t * 8) + 3 - i) % 3 ? '#e89b12' : '#fff35c'));
    if (this.key?.visible) { this.key.rotation.y = t * 2; this.key.position.y = this.track.key.y + Math.sin(t * 3) * 0.15; }
    for (const s of this.swings) s.g.rotation.x = -swingAt(s, clock) * 0.5;
    for (const f of this.flags) f.cloths.forEach((c, i) => { c.rotation.y = Math.sin(t * 5 + i) * 0.35; });
    for (const p of this.pads) { p.squash = Math.max(0, p.squash - dt * 3); p.scale.y = 1 - Math.sin(p.squash * 9) * p.squash * 0.7; }
    for (const b of this.bits) if (b.on) {
      b.v.y -= 20 * dt; b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt);
      if (b.p.y < FLOOR + 0.4) { b.p.y = FLOOR + 0.4; if (Math.abs(b.v.y) < 2) { b.on = false; b.r.x = b.r.z = 0; } b.v.y *= -0.42; b.v.x *= 0.7; b.v.z *= 0.7; b.w.multiplyScalar(0.6); }
      this.drawBit(b);
    }
    this.drawPool(this.pool.chip, dt); this.drawPool(this.pool.puff, dt);
  }
  // Where a swinging ball is right now.
  swingPos(s, clock) { const a = swingAt(s, clock) * 0.5; return { x: s.x, y: s.y + ROPE + 1.25 - Math.cos(a) * ROPE, z: s.z + Math.sin(a) * ROPE }; }
  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); const m = o.material; if (m && m !== TOY) { m.map?.dispose(); m.dispose(); } });
  }
}
