// The joints of the puppets. A hen or a dog is one clay model whose pieces hang on joints, so any pose can flow into any other.
// The bake script stands the models in REST with these same joints, which is why the two can't drift apart.
// A joint is twelve numbers: three rows of a turn (and scale) with a slide at the end of each row.
export const JOINTS = 18;
const make = () => new Float64Array(12);
const scratch = Array.from({ length: 40 }, make);
function turn(m, x, y, z, k = 1) {   // about y, then x, then z
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  m[0] = (cy * cz + sy * sx * sz) * k; m[1] = (sy * sx * cz - cy * sz) * k; m[2] = sy * cx * k; m[4] = cx * sz * k; m[5] = cx * cz * k; m[6] = -sx * k; m[8] = (cy * sx * sz - sy * cz) * k; m[9] = (sy * sz + cy * sx * cz) * k; m[10] = cy * cx * k; m[3] = m[7] = m[11] = 0; return m;
}
export function join(o, a, b) { for (let r = 0; r < 12; r += 4) { const x = a[r], y = a[r + 1], z = a[r + 2]; o[r] = x * b[0] + y * b[4] + z * b[8]; o[r + 1] = x * b[1] + y * b[5] + z * b[9]; o[r + 2] = x * b[2] + y * b[6] + z * b[10]; o[r + 3] = x * b[3] + y * b[7] + z * b[11] + a[r + 3]; } return o; }
const slide = (m, x, y, z) => { m[3] = x; m[7] = y; m[11] = z; return m; };
const pivot = (m, x, y, z) => slide(m, x - m[0] * x - m[1] * y - m[2] * z, y - m[4] * x - m[5] * y - m[6] * z, z - m[8] * x - m[9] * y - m[10] * z);   // turn about a point
export function undo(m) {   // the way back, for joints that turn, slide and scale evenly
  const k = 1 / (m[0] ** 2 + m[4] ** 2 + m[8] ** 2), o = make(); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) o[r * 4 + c] = m[c * 4 + r] * k; o[r * 4 + 3] = -(o[r * 4] * m[3] + o[r * 4 + 1] * m[7] + o[r * 4 + 2] * m[11]); } return o;
}

// ---- hen ----  Every number is something an animator would nudge. L and R are the hen's screen left and right.
export const HEN = { yaw: 0, head: 0, tip: 0, lean: 0, roll: 0, bob: 0, neck: 0, wingL: 0.3, wingR: 0.3, sweepL: 0, sweepR: 0, legL: 0, legR: 0, liftL: 0, liftR: 0, brow: 0, browUp: 0, beak: 0.1, eye: 1, tongue: 0, fly: 0, sit: 0, dent: 0 };
export const H = { body: 0, head: 1, wingL: 2, wingR: 3, flyL: 4, flyR: 5, eyeL: 6, eyeR: 7, browL: 8, browR: 9, beak: 10, jaw: 11, tongue: 12, legL: 13, legR: 14, bootL: 15, bootR: 16, cork: 17 };
export function hen(q, o, full = false) {   // full shows every piece at once, for baking
  const [A, B, N, P, L, M] = scratch, bob = q.bob, ey = 0.92, by = ey - 0.075, fly = full ? 1 : q.fly, grow = v => Math.max(0.0001, v);
  turn(A, 0, q.yaw, 0); join(B, A, pivot(turn(L, q.lean, 0, q.roll), 0, 0.36 + bob, 0)); join(o[0], B, slide(turn(L, 0, 0, 0), 0, bob, 0));
  pivot(turn(L, q.tip, q.head, 0), 0, 0.8, 0.04); L[7] += q.neck; join(N, o[0], L); o[1].set(N);
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, w = i ? q.wingR : q.wingL;
    join(o[2 + i], o[0], slide(turn(L, i ? q.sweepR : q.sweepL, 0, s * w, full ? 1 : grow(1 - fly)), s * 0.3, 0.62, 0)); join(o[4 + i], o[0], slide(turn(L, 0, 0, s * w, full ? 1 : grow(fly)), s * 0.3, 0.62, 0));
    join(o[6 + i], N, slide(turn(L, -0.12, s * 0.42, 0, q.eye), s * 0.115, ey, 0.185)); join(o[8 + i], N, slide(turn(L, 0, s * 0.35, s * q.brow), s * 0.112, ey + 0.1 + q.browUp * 0.8 - Math.abs(q.brow) * 0.02, 0.185));
    const leg = i ? q.legR : q.legL, u = full ? 0 : q.sit, air = full ? 0 : q.fly; join(P, A, pivot(turn(M, q.lean * air, 0, q.roll * air), 0, 0.36 + bob, 0));
    join(o[13 + i], P, slide(turn(L, leg + (-1.35 - leg) * u, s * 0.35 * u, 0), s * (0.14 + 0.01 * u), 0.34 + bob - 0.07 * u, 0.2 * u)); join(o[15 + i], o[13 + i], slide(turn(L, 0, 0, 0), 0, i ? q.liftR : q.liftL, 0));
  }
  join(o[10], N, slide(turn(L, -q.beak * 0.4, 0, 0), 0, by, 0.21)); join(o[11], N, slide(turn(L, q.beak * 1.6, 0, 0), 0, by - 0.045, 0.2));
  join(o[12], N, slide(turn(L, 0, 0, 0, full ? 1 : grow(q.tongue)), 0, by - 0.05, 0.26)); join(o[17], o[0], slide(turn(L, 1.5, 0, 0, full ? 1 : grow(q.dent)), 0.02, 0.5, 0.36)); return o;
}
// The same pose facing the other way.
const SWAP = ['wing', 'sweep', 'leg', 'lift'];
export function mirror(q) { q.yaw = -q.yaw; q.head = -q.head; q.roll = -q.roll; for (const k of SWAP) { const l = q[k + 'L']; q[k + 'L'] = q[k + 'R']; q[k + 'R'] = l; } return q; }

// ---- dog ----
export const DOG = { yaw: 0, bob: 0, nod: 0, head: 0, cock: 0, a: 0, b: 0, tail: 0, sad: 0 };
export const D = { body: 0, head: 1, tongue: 2, eyes: 3, leg: 4, tail: 8 };
export const PAWS = [[-0.17, 0.2], [0.17, 0.2], [-0.17, -0.5], [0.17, -0.5]];
export function dog(q, o, full = false) {
  const [A, , , , L] = scratch; turn(A, 0, q.yaw, 0); join(o[0], A, slide(turn(L, 0, 0, 0), 0, q.bob, 0)); join(o[1], o[0], slide(turn(L, q.nod, q.head, q.cock), 0, 0.86 - 0.08 * q.sad, 0.42));
  const part = (at, v, x, y, z) => { turn(L, 0, 0, 0, full ? 1 : Math.max(0.0001, v)); join(o[at], o[1], pivot(L, x, y, z)); }; part(2, 1 - q.sad, 0.03, -0.1, 0.25); part(3, q.sad, 0, 0.05, 0.2);
  PAWS.forEach(([x, z], i) => join(o[4 + i], A, slide(turn(L, (i === 0 || i === 3 ? q.a : q.b), 0, 0), x, 0.38 - 0.1 * q.sad, z)));
  join(o[8], o[0], slide(turn(L, -1.9 * q.sad, 0, q.tail), 0, 0.66, -0.66)); for (let i = 9; i < JOINTS; i++) o[i].set(o[0]); return o;
}
export const joints = () => Array.from({ length: JOINTS }, make);
// The way back from the pose each model was baked in.
export const REST = { hen: hen(HEN, joints(), true).map(undo), dog: dog(DOG, joints(), true).map(undo) };
