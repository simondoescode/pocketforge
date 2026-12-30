// The locals: a few onlookers round each hole who watch the balls and jump about when one goes in, and some that fly over.
import * as T from './vendor/three.js';
import { Batch, V, box, ball, cyl, cone, ring } from './props.js';
import { FIRST, LOCALS as FOLK, FLYERS as BIRDS } from './towns.js';

const both = f => { f(-1); f(1); };
// Everybody faces -y. The seat stays still while its owner hops.
const LOCALS = [
  { seat: B => B.add(cyl(0.2, 0.26, 2.2, 10), '#a8713c', 0, -0.9, 0).add(cyl(0.3, 0.3, 0.12, 12), '#8a5a2c', 0, 0.2, 0),                         // a gull on a post
    who: B => { B.add(ball(0.36, 10, 7), '#ffffff', 0, 0.62, 0.04, { s: [0.9, 0.86, 1.2] }).add(ball(0.24, 11, 8), '#ffffff', 0, 1.02, -0.26).add(cone(0.07, 0.24, 8), '#ff9b2f', 0, 0.98, -0.56, { rx: 1.57 }).add(cone(0.16, 0.36, 4), '#8f9bab', 0, 0.66, 0.52, { rx: 1.5, s: [1, 1, 0.4] }); both(s => B.add(ball(0.3, 10, 7), '#aab6c6', s * 0.27, 0.68, 0.12, { s: [0.32, 0.6, 1.15] }).add(ball(0.045, 8, 6), '#2a2140', s * 0.12, 1.08, -0.44).add(cyl(0.025, 0.025, 0.3, 5), '#ff9b2f', s * 0.1, 0.32, 0)); } },
  { seat: B => B.add(cyl(0.72, 0.6, 0.16, 20), '#ffffff', 0, 0.02, 0).add(cyl(0.5, 0.5, 0.04, 18), '#ff9fc0', 0, 0.12, 0),                         // a gingerbread man on a saucer
    who: B => { B.add(ball(0.34, 10, 7), '#c67f3e', 0, 1.06, 0, { s: [1, 1, 0.5] }).add(ball(0.32, 11, 8), '#c67f3e', 0, 0.56, 0, { s: [0.95, 1.05, 0.5] }).add(ring(0.12, 0.022, 6, 14), '#ffffff', 0, 1, -0.15, { s: [1, 0.55, 1] }); for (const h of [0.46, 0.68]) B.add(ball(0.055, 8, 6), '#7fd0c0', 0, h, -0.17); both(s => B.add(ball(0.13, 9, 6), '#c67f3e', s * 0.4, 0.76, 0, { s: [1.7, 0.85, 0.8], rz: s * 0.6 }).add(ball(0.05, 8, 6), '#fff3df', s * 0.54, 0.86, -0.08).add(ball(0.15, 9, 6), '#c67f3e', s * 0.17, 0.24, 0, { s: [0.9, 1.3, 0.8] }).add(ball(0.05, 8, 6), '#ffffff', s * 0.12, 1.14, -0.15)); } },
  { seat: B => B.add(cyl(0.95, 1.1, 0.26, 7), '#eaf5ff', 0, 0, 0),                                                                                  // a seal on a floe
    who: B => { B.add(ball(0.42, 10, 7), '#8794ad', 0, 0.48, 0.16, { s: [0.95, 0.95, 1.4], rx: -0.5 }).add(ball(0.3, 10, 7), '#8794ad', 0, 0.98, -0.2).add(ball(0.15, 9, 6), '#dfe6f2', 0, 0.9, -0.43, { s: [1.25, 0.8, 0.8] }).add(ball(0.055, 8, 6), '#2a2140', 0, 0.98, -0.54).add(ball(0.2, 9, 6), '#6f7c96', 0, 0.24, 0.8, { s: [1.5, 0.3, 0.8] }); both(s => B.add(ball(0.055, 8, 6), '#2a2140', s * 0.14, 1.07, -0.45).add(ball(0.18, 9, 6), '#6f7c96', s * 0.42, 0.26, -0.12, { s: [1.3, 0.3, 0.8], ry: s * 0.4 })); } },
  { seat: B => B.add(ball(0.56, 12, 7), '#ff8a2f', 0, 0, 0, { s: [1.1, 0.72, 1.1] }).add(cyl(0.6, 0.8, 0.3, 9), '#3d5a4a', 0, -0.4, 0),            // a black cat on a pumpkin
    who: B => { B.add(ball(0.3, 11, 8), '#5a4d80', 0, 0.68, 0.06, { s: [0.9, 1.2, 0.95] }).add(ball(0.27, 11, 8), '#5a4d80', 0, 1.16, -0.06).add(ball(0.03, 6, 6), '#ff9fc0', 0, 1.12, -0.33).add(cyl(0.05, 0.05, 0.66, 8), '#5a4d80', 0.28, 0.82, 0.3, { rz: -0.5 }).add(ball(0.08, 8, 6), '#5a4d80', 0.44, 1.12, 0.3); both(s => B.add(cone(0.1, 0.22, 4), '#5a4d80', s * 0.16, 1.44, -0.04, { rz: -s * 0.25 }).add(ball(0.07, 9, 6), '#ffe27a', s * 0.11, 1.2, -0.27).add(ball(0.03, 6, 6), '#1c1430', s * 0.11, 1.2, -0.33, { s: [0.7, 1.4, 1] }).add(ball(0.09, 8, 6), '#5a4d80', s * 0.13, 0.4, -0.2)); } },
  { seat: B => B.add(ball(0.75, 9, 5), '#8b8fab', 0, -0.2, 0, { s: [1.05, 0.5, 0.95] }),                                                            // a little green one on a rock
    who: B => { B.add(ball(0.32, 11, 8), '#8fdc5a', 0, 0.5, 0, { s: [0.85, 1.05, 0.8] }).add(ball(0.34, 10, 7), '#9fe86a', 0, 1.02, 0, { s: [1.15, 0.9, 0.95] }).add(ball(0.15, 9, 6), '#ffffff', 0, 1.1, -0.27).add(ball(0.075, 8, 8), '#2a2140', 0, 1.1, -0.39).add(ring(0.09, 0.02, 6, 12), '#2f6b2a', 0, 0.88, -0.3, { s: [1, 0.5, 1] }); both(s => B.add(cyl(0.02, 0.02, 0.32, 5), '#6fbf45', s * 0.17, 1.4, 0, { rz: -s * 0.3 }).add(ball(0.065, 8, 6), '#ff6fd8', s * 0.22, 1.57, 0).add(ball(0.09, 8, 6), '#8fdc5a', s * 0.34, 0.62, -0.04, { s: [0.9, 1.6, 0.9], rz: s * 0.6 })); } },
  { seat: B => { B.add(ring(0.62, 0.2, 7, 14), '#b98a4e', 0, 0, 0, { rx: 1.5708 }).add(cyl(0.6, 0.5, 0.2, 12), '#d8b070', 0, -0.04, 0); },                 // a baby dinosaur in a nest
    who: B => { B.add(ball(0.34, 11, 8), '#ff9b4a', 0, 0.42, 0.06, { s: [0.9, 1.05, 0.95] }).add(ball(0.26, 10, 7), '#ffe0ae', 0, 0.38, -0.1, { s: [0.85, 1, 0.8] }).add(ball(0.32, 11, 8), '#ff9b4a', 0, 0.96, -0.08, { s: [1, 0.92, 1.05] }).add(ball(0.17, 9, 6), '#ffb46e', 0, 0.88, -0.36, { s: [1.2, 0.8, 0.9] }).add(cone(0.16, 0.5, 8), '#ff9b4a', 0, 0.3, 0.5, { rx: -1.3 }); for (let i = 0; i < 4; i++) B.add(cone(0.08, 0.18, 4), '#8f6be8', 0, 1.28 - i * 0.22, 0.02 + i * 0.13 + (i > 1 ? 0.06 : 0), { rx: 0.5 }); both(s => B.add(ball(0.075, 8, 6), '#ffffff', s * 0.14, 1.08, -0.32).add(ball(0.04, 8, 6), '#2a2140', s * 0.14, 1.09, -0.385).add(ball(0.08, 8, 6), '#ff9b4a', s * 0.3, 0.52, -0.16, { s: [1.3, 0.7, 0.8], rz: s * 0.4 })); } },
  { seat: B => { B.add(cyl(0.6, 0.6, 0.34, 20), '#e8404a', 0, 0, 0).add(cyl(0.62, 0.62, 0.08, 20), '#ffd23e', 0, 0.14, 0); },                             // a toy soldier on a drum
    who: B => { B.add(cyl(0.24, 0.28, 0.52, 14), '#e8404a', 0, 0.66, 0).add(ball(0.25, 12, 9), '#ffd9b0', 0, 1.12, 0).add(cyl(0.24, 0.22, 0.46, 14), '#2a2140', 0, 1.46, 0).add(ball(0.24, 12, 8), '#2a2140', 0, 1.68, 0, { s: [1, 0.6, 1] }).add(cyl(0.255, 0.255, 0.05, 14), '#ffd23e', 0, 1.27, 0).add(box(0.1, 0.5, 0.05), '#ffffff', 0, 0.68, -0.26).add(ball(0.035, 6, 6), '#ff8a8a', 0, 1.08, -0.26); both(s => B.add(cyl(0.1, 0.12, 0.34, 10), '#2f5fae', s * 0.12, 0.3, 0).add(ball(0.12, 9, 6), '#e8404a', s * 0.32, 0.72, 0, { s: [0.75, 1.9, 0.8], rz: s * 0.25 }).add(ball(0.035, 6, 6), '#2a2140', s * 0.09, 1.16, -0.235).add(ball(0.045, 6, 6), '#ffd23e', s * 0.15, 0.8, -0.22)); } },
  ...FOLK
];
// Wings are folded up in the model, and beat by stretching it up and down.
const wings = (B, c, w, d, up) => both(s => B.add(ball(0.5, 10, 6), c, s * w * 0.5, up * 0.5, 0, { s: [w, 0.05, d], rz: s * Math.atan2(up, w) }));
const FLYERS = [
  B => { B.add(ball(0.2, 10, 7), '#ffffff', 0, 0, 0, { s: [0.8, 0.7, 1.9] }).add(cone(0.05, 0.16, 6), '#ff9b2f', 0, 0, -0.44, { rx: 1.57 }); wings(B, '#e9eef6', 0.95, 0.4, 0.45); },
  B => { B.add(ball(0.06, 8, 6), '#5a3017', 0, 0, 0, { s: [0.8, 0.8, 3.4] }); wings(B, '#ff8fd0', 0.5, 0.5, 0.42); },
  B => { B.add(ball(0.15, 10, 7), '#a4623c', 0, 0, 0, { s: [0.9, 0.85, 1.6] }).add(ball(0.12, 9, 6), '#ff5c4d', 0, -0.04, -0.12).add(cone(0.03, 0.1, 6), '#ffd23e', 0, 0.02, -0.3, { rx: 1.57 }); wings(B, '#8a4e2c', 0.5, 0.34, 0.32); },
  B => { B.add(ball(0.16, 10, 7), '#4a3f6b', 0, 0, 0, { s: [0.9, 1, 1.1] }); both(s => B.add(cone(0.05, 0.14, 4), '#4a3f6b', s * 0.08, 0.18, -0.06).add(ball(0.03, 6, 6), '#ffe27a', s * 0.06, 0.04, -0.17)); wings(B, '#5b4e84', 0.72, 0.46, 0.4); },
  B => { B.add(ball(0.42, 16, 8), '#c8d2ee', 0, 0, 0, { s: [1, 0.26, 1] }).add(ball(0.2, 10, 7), '#36c5e8', 0, 0.08, 0); for (let i = 0; i < 6; i++) B.add(ball(0.05, 6, 6), i % 2 ? '#ffd23e' : '#ff6fd8', Math.cos(i * 1.047) * 0.34, -0.03, Math.sin(i * 1.047) * 0.34); },
  B => { B.add(ball(0.18, 10, 7), '#c96f4a', 0, 0, 0, { s: [0.8, 0.75, 2] }).add(cone(0.08, 0.5, 6), '#ffce7a', 0, 0.02, -0.55, { rx: 1.57 }).add(cone(0.07, 0.36, 5), '#c96f4a', 0, 0.12, 0.02, { rx: 1.2 }); wings(B, '#e08a5a', 1.15, 0.5, 0.4); },
  B => { B.add(cone(0.3, 1, 3), '#ffffff', 0, 0, 0, { rx: 1.57, s: [1.4, 1, 0.16] }).add(cone(0.1, 1, 3), '#cfe0f2', 0, -0.08, 0, { rx: 1.57, s: [0.4, 1, 1.6] }); },
  ...BIRDS
];
const O = new T.Object3D();
const many = (make, n, shadow) => { const B = new Batch(); make(B); const one = B.mesh(), m = new T.InstancedMesh(one.geometry, one.material, n); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = false; return m; };

// Rides on the islands next door: a roundabout, a see-saw and a pair of swings. at(k, a) is seat k's place and lean when the
// ride is at a, which is also how it is drawn: still parts, and one part that turns, tips or swings.
const RIDES = [
  { seats: 4, speed: 1.1, still: (B, c) => B.add(cyl(0.3, 0.45, 0.3, 14), c[1], 0, 0.12, 0), moves: (B, c) => { B.add(cyl(1.5, 1.5, 0.14, 26), c[0], 0, 0.34, 0).add(cyl(1.3, 1.3, 0.04, 26), '#fff6df', 0, 0.42, 0).add(cyl(0.09, 0.09, 1.2, 8), c[1], 0, 0.95, 0).add(ball(0.2, 10, 8), c[1], 0, 1.6, 0); for (let i = 0; i < 4; i++) B.add(ring(0.42, 0.045, 6, 14), c[1], Math.cos(i * 1.571 + 0.785) * 0.8, 0.55, Math.sin(i * 1.571 + 0.785) * 0.8, { ry: i * 1.571 + 0.785 }); },
    pose: (m, t) => m.rotation.set(0, t, 0), seat: k => [Math.cos(k * 1.571) * 1.02, 0.44, Math.sin(k * 1.571) * 1.02, -k * 1.571 - 1.571] },
  { seats: 2, speed: 1.9, still: (B, c) => B.add(cone(0.5, 0.75, 4), c[1], 0, 0.36, 0, { ry: 0.785 }), pivot: 0.72, moves: (B, c) => { B.add(box(3.9, 0.13, 0.5), c[0], 0, 0, 0); both(s => B.add(cyl(0.04, 0.04, 0.5, 6), c[1], s * 1.15, 0.3, 0).add(box(0.08, 0.08, 0.5), c[1], s * 1.15, 0.52, 0)); }, pose: (m, t) => m.rotation.set(0, 0, Math.sin(t) * 0.3), seat: k => [k ? 1.6 : -1.6, 0.07, 0, k ? 1.571 : -1.571] },
  { seats: 2, speed: 2.2, still: (B, c) => { both(s => both(q => B.add(cyl(0.07, 0.07, 3, 7), c[1], s * 1.5, 1.35, q * 0.55, { rx: q * 0.38 }))); B.add(cyl(0.08, 0.08, 3.2, 8), c[1], 0, 2.72, 0, { rz: 1.5708 }); }, pivot: 2.7, moves: (B, c) => both(s => { B.add(box(0.72, 0.1, 0.5), c[0], s * 0.72, -2.1, 0); both(q => B.add(cyl(0.022, 0.022, 2.1, 5), '#5a4a63', s * 0.72 + q * 0.32, -1.05, 0)); }), pose: (m, t) => m.rotation.set(Math.sin(t) * 0.62, 0, 0), seat: k => [k ? 0.72 : -0.72, -2.05, 0, 0] }
];
const P = new T.Object3D(), MM = new T.Matrix4();
// spots: [x, y, height] places beside the course for those who only watch. places: islands with room for a ride.
export function crowd(C, spots, places, th) {
  const rides = places.map(([x, y, h, r], i) => { const R = RIDES[(C.n + i) % 3], c = [th.accent, th.accent2], box = new T.Group(), a = new Batch(), b = new Batch(); R.still(a, c); R.moves(b, c); const m = b.mesh(); m.position.y = R.pivot || 0; box.position.copy(V(x, y, h)); box.rotation.y = x + y; box.scale.setScalar(Math.min(1.25, r / 2.3)); box.add(a.mesh(), m); return { R, box, m, t: i * 2 }; }), riders = rides.reduce((t, q) => t + q.R.seats, 0);
  const n = C.course, kind = LOCALS[n], group = new T.Group(), seats = many(kind.seat, Math.max(1, spots.length), false), folk = many(kind.who, Math.max(1, spots.length + riders), true), birds = many(FLYERS[n], 4, true), high = [1.05, 0.12, 0.13, 0.5, 0.3, 0.1, 0.17, ...FOLK.map(q => q.high)][n];
  seats.count = spots.length; folk.count = spots.length + riders; for (const q of rides) group.add(q.box); spots.forEach(([x, y, h], i) => { O.position.copy(V(x, y, h + high)); O.rotation.set(0, i, 0); O.scale.setScalar(1.15); O.updateMatrix(); seats.setMatrixAt(i, O.matrix); }); group.add(seats, folk, birds);
  const yaw = spots.map((_, i) => i), [x0, y0, x1, y1] = C.box; let glad = -9, long = 1, where = null, tense = false, held = 0, sigh = -9, from = null; O.rotation.order = 'YXZ';
  return { group, shade(on) { folk.castShadow = on; },
    cheer(time, at, big) { glad = time; long = big ? 3.4 : 1.6; where = at; },
    hush(on) { tense = on; }, gasp(time, at) { sigh = time; from = at; },       // holding their breath, and the groan when it goes past
    tick(time, balls, dt) {
      held += ((tense ? 1 : 0) - held) * (1 - Math.exp(-9 * dt));
      spots.forEach(([x, y, h], i) => {
        // Look at the nearest ball on the move, or else the nearest one.
        let best = null, d = 1e9; for (const b of balls) if (b.m > 0 && b.m < 6) { const q = Math.hypot(b.x - x, b.y - y) - (b.m === 2 || b.m === 3 ? 30 : 0); if (q < d) { d = q; best = b; } }
        const on = time - glad, near = where && Math.hypot(where[0] - x, where[1] - y) < (long > 2 ? 40 : 14), joy = near && on < long ? Math.min(1, (long - on) * 3) : 0, hop = Math.abs(Math.sin(time * 9 + i * 1.7)) * joy;
        if (best) { let t = Math.atan2(best.x - x, best.y - y) + Math.PI; t = (t - yaw[i]) % 6.283; if (t > Math.PI) t -= 6.283; if (t < -Math.PI) t += 6.283; yaw[i] += t * Math.min(1, dt * 4); }
        const ago = time - sigh - i * 0.03, back = from && ago > 0 && ago < 1 && Math.hypot(from[0] - x, from[1] - y) < 14 ? Math.sin(ago * Math.PI) : 0, lean = held * (1 - joy);
        const idle = Math.sin(time * 2.2 + i * 2) * 0.03 * (1 - held); O.position.copy(V(x, y, h + high + hop * 0.75 + back * 0.3)); O.rotation.set(lean * 0.34 - back * 0.55, -yaw[i], Math.sin(time * 14 + i) * 0.22 * joy + lean * Math.sin(time * 40 + i) * 0.03); O.scale.set(1.15 * (1 - idle - hop * 0.08 - lean * 0.06), 1.15 * (1 + idle + hop * 0.12 + lean * 0.12), 1.15); O.updateMatrix(); folk.setMatrixAt(i, O.matrix);
      });
      let at = spots.length; for (const q of rides) {
        const joy = time - glad < long ? 1.6 : 1; q.t += dt * q.R.speed * joy; q.R.pose(q.m, q.t); q.box.updateMatrixWorld(true);
        for (let k = 0; k < q.R.seats; k++) { const [x, h, y, turn] = q.R.seat(k); P.position.set(x, h - 0.16, -y); P.rotation.set(0, turn, 0); P.scale.setScalar(0.8); P.updateMatrix(); folk.setMatrixAt(at++, MM.multiplyMatrices(q.m.matrixWorld, P.matrix)); }
      }
      folk.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 4; i++) {
        const w = 0.16 + i * 0.03, a = time * w * (i % 2 ? 1 : -1) + i * 1.9, rx = (x1 - x0) * 0.62 + 4 + i, ry = (y1 - y0) * 0.62 + 3 + i, s = i % 2 ? 1 : -1, beat = n === 4 || n === 6 || n > FIRST ? 1 : 0.5 + 0.75 * Math.sin(time * (n === 1 ? 15 : 9 + i) + i);
        O.position.copy(V((x0 + x1) / 2 + Math.cos(a) * rx, (y0 + y1) / 2 + Math.sin(a) * ry, 2.2 + i * 0.5 + Math.sin(time * 1.3 + i * 2) * 0.5)); O.rotation.set(0, -Math.atan2(-Math.sin(a) * rx * s, Math.cos(a) * ry * s), 0); O.scale.set(1.3, 1.3 * Math.max(0.1, beat), 1.3); O.updateMatrix(); birds.setMatrixAt(i, O.matrix);
      }
      birds.instanceMatrix.needsUpdate = true;
    } };
}
