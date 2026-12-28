// The cast: hens in every pose, the sheepdog, and the small things that fly off them.
import { V, ball, egg, stick, drum, melt, cut, turn, place, Model, hex, lumpSeed } from './clay.mjs';
const CREAM = hex(0xf4ead8), COMB = hex(0xc8372d), BEAK = hex(0xe8a02c), LEG = hex(0xdf8a2a), INK = hex(0x1c1714), BROW = hex(0x4a2c1c), RED = hex(0xb93a2b), GREEN = hex(0x3f6b3c), RIM = hex(0xe9dcc0), CORK = hex(0xc99a63);
const chain = (...fs) => f => fs.reduce((g, h) => h(g), f);

// A hen facing +z, feet on the ground. Every number is something an animator would nudge.
export function hen(name, o = {}) {
  const { yaw = 0, legs = [0, 0], lift = [0, 0], bob = 0, lean = 0, roll = 0, wings = [0.15, 0.15], sweep = [0, 0], fly = false, head = 0, tip = 0, brow = 0, browUp = 0, beak = 0.1, eye = 1, neck = 0, dent = false, sit = false, tongue = false, step = 0.05, warp = null, seed = 1 } = o;
  lumpSeed(seed); const m = new Model(name), hip = [0, 0.36 + bob, 0], detail = step < 0.07;
  const body = turn(lean, 0, roll), all = turn(0, yaw, 0), top = [0, 0.86 + bob + neck, 0.05], H = turn(tip, head, 0);
  const B = f => place(place(f, body, hip), all), N = f => B(place(f, H, [0, 0.8 + bob, 0.04])), W = f => place(f, all);
  // One pear of clay for body, neck and head, with a tail pinched out of the back.
  let pear = melt(0.2, egg([0, 0.5 + bob, -0.02], [0.36, 0.31, 0.37]), stick([0, 0.6 + bob, 0.02], [0, 0.9 + bob + neck, 0.06], 0.22, 0.17));
  pear = melt(0.1, pear, stick([0, 0.62 + bob, -0.28], [0, 0.86 + bob, -0.5], 0.13, 0.05), stick([0, 0.6 + bob, -0.28], [0.13, 0.78 + bob, -0.5], 0.1, 0.045), stick([0, 0.6 + bob, -0.28], [-0.13, 0.78 + bob, -0.5], 0.1, 0.045));
  const skull = place(ball(top, 0.2), H, [0, 0.8 + bob, 0.04]); let skin = melt(0.12, pear, skull);
  if (dent) skin = cut(0.05, skin, egg([0.02, 0.5 + bob, 0.4], [0.16, 0.16, 0.17]));
  m.clay(B(skin), CREAM, step, { tint: 1, lumps: 0.009, k: 10 });
  if (dent) m.clay(B(place(drum([0, 0, 0], 0.085, 0.1, 0.02), turn(1.5, 0, 0), [0, 0, 0], [0.02, 0.5 + bob, 0.36])), CORK, step * 0.7, { lumps: 0 });
  // Wings
  for (const s of [-1, 1]) { const i = s < 0 ? 0 : 1, a = wings[i], at = [s * 0.3, 0.62 + bob, 0]; const len = fly ? 0.62 : 0.4;
    let f = fly ? melt(0.07, stick([0, 0, 0.04], [s * len, 0, -0.02], 0.1, 0.06), stick([s * 0.14, 0, -0.06], [s * len * 0.92, 0, -0.2], 0.075, 0.045), stick([s * 0.1, 0, -0.1], [s * len * 0.6, 0, -0.27], 0.07, 0.04)) : melt(0.06, egg([s * 0.03, -0.14, 0], [0.075, 0.2, 0.16]), stick([s * 0.03, -0.2, -0.04], [s * 0.04, -0.3, -0.17], 0.07, 0.04), stick([s * 0.03, -0.12, -0.06], [s * 0.04, -0.16, -0.23], 0.06, 0.035));
    m.clay(B(place(f, fly ? turn(0, 0, s * a) : turn(sweep[i], 0, s * a), [0, 0, 0], at)), p => CREAM.map(v => v * 0.9), step, { tint: 1, lumps: 0.005 }); }
  // Face: flat button eyes set wide, heavy eyebrows, a blunt beak
  const ey = 0.92 + bob + neck, fine = Math.min(step, 0.04);
  for (const s of [-1, 1]) {
    const e = [s * 0.115, ey, 0.185], out = turn(-0.12, s * 0.42, 0);
    m.clay(N(place(egg([0, 0, 0], [0.09 * eye, 0.096 * eye, 0.056]), out, [0, 0, 0], e)), hex(0xfffaf0), fine * 0.62, { lumps: 0, vary: 0 });
    m.clay(N(place(egg([-s * 0.014, -0.005, 0.05], [0.043, 0.047, 0.024]), out, [0, 0, 0], e)), INK, fine * 0.5, { lumps: 0, vary: 0 });
    m.clay(N(place(stick([-0.07, 0, 0], [0.07, 0, 0], 0.036, 0.03), turn(0, s * 0.35, s * brow), [0, 0, 0], [s * 0.112, ey + 0.1 + browUp * 0.8 - Math.abs(brow) * 0.02, 0.185])), BROW, fine * 0.62, { lumps: 0.002 });
  }
  const by = ey - 0.075;
  m.clay(N(place(melt(0.03, stick([0, 0, 0], [0, -0.02, 0.17], 0.07, 0.026)), turn(-beak * 0.4, 0, 0), [0, 0, 0], [0, by, 0.21])), BEAK, fine * 0.75, { lumps: 0.002 });
  m.clay(N(place(stick([0, 0, 0], [0, -0.01, 0.12], 0.05, 0.022), turn(beak * 1.6, 0, 0), [0, 0, 0], [0, by - 0.045, 0.2])), hex(0xcf8420), fine * 0.75, { lumps: 0 });
  if (tongue) m.clay(N(stick([0, by - 0.05, 0.26], [0.03, by - 0.13, 0.4], 0.032, 0.036)), hex(0xe07a86), fine * 0.6, { lumps: 0 });
  m.clay(N(melt(0.03, ball([0, by - 0.14, 0.21], 0.045), ball([0, by - 0.18, 0.21], 0.04))), COMB, fine * 0.75, { lumps: 0.003 });
  m.clay(N(melt(0.035, stick([0, ey + 0.12, 0.12], [0, ey + 0.22, 0.15], 0.05, 0.045), stick([0, ey + 0.13, 0.03], [0, ey + 0.26, 0.02], 0.055, 0.05), stick([0, ey + 0.1, -0.07], [0, ey + 0.2, -0.12], 0.05, 0.042))), COMB, step * 0.7, { lumps: 0.004 });
  // Legs in odd wellies
  for (const s of [-1, 1]) { const i = s < 0 ? 0 : 1, a = legs[i], up = lift[i], hp = [s * 0.14, 0.34 + bob, 0], L = f => sit ? W(place(f, turn(-1.35, s * 0.35, 0), [0, 0, 0], [s * 0.15, 0.2 + bob, 0.2])) : (fly ? B : W)(place(f, turn(a, 0, 0), [0, 0, 0], hp)), y = -0.34 + up;
    if (detail) m.clay(L(stick([0, 0.02, 0], [0, y + 0.18, 0], 0.036)), LEG, 0.045, { lumps: 0 });
    m.clay(L(melt(0.05, stick([0, y + 0.19, 0], [0, y + 0.07, 0], 0.075, 0.07), egg([0, y + 0.05, 0.075], [0.085, 0.06, 0.15]))), s < 0 ? RED : GREEN, step * 0.8, { lumps: 0.003 });
    if (detail) m.clay(L(drum([0, y + 0.21, 0], 0.088, 0.02, 0.018)), RIM, 0.035, { lumps: 0 }); }
  return m.finish({ floor: !fly, warp });
}
const press = (ky, kx) => p => [p[0] * kx, p[1] * ky, p[2] * kx];

export function cast() {
  const out = [], T = Math.PI * 2, side = 1.02;
  // Strutting: six poses, chest first, knees high
  for (let i = 0; i < 6; i++) { const a = i / 6 * T, s = Math.sin(a); out.push(hen('walk' + i, { yaw: side, head: -0.62, legs: [s * 0.75, -s * 0.75], lift: [Math.max(0, Math.cos(a)) * 0.13, Math.max(0, -Math.cos(a)) * 0.13], bob: 0.035 * Math.abs(Math.cos(a)), lean: -0.08 + 0.05 * Math.cos(2 * a), roll: 0.05 * s, wings: [0.2 + 0.08 * s, 0.2 - 0.08 * s], sweep: [-s * 0.3, s * 0.3], tip: 0.07 * Math.cos(2 * a), brow: 0.16, browUp: 0.01, seed: i + 1, step: 0.048 })); }
  out.push(hen('pose0', { yaw: 0.55, head: -0.45, lean: -0.22, wings: [0.75, 0.75], sweep: [0.5, 0.5], legs: [0, -0.2], brow: 0.22, browUp: 0.02, beak: 0.25, neck: 0.03, seed: 8, step: 0.048 }));
  out.push(hen('pose1', { yaw: 0.45, head: -0.5, lean: -0.18, wings: [0.9, 0.9], sweep: [0.5, 0.5], legs: [0, -0.2], brow: -0.25, browUp: 0.035, beak: 0.05, roll: 0.08, seed: 9, step: 0.048 }));
  out.push(hen('slip', { yaw: 0.8, head: -0.5, sit: true, bob: -0.2, lean: -0.35, wings: [1.7, 1.7], brow: -0.45, browUp: 0.05, eye: 1.2, beak: 0.5, seed: 10, step: 0.052 }));
  // Flying badly
  const beat = [1.05, 0.6, -0.1, -0.7, -0.35, 0.45];
  for (let i = 0; i < 6; i++) { const o = { fly: true, yaw: 1.12, head: -0.6, lean: 0.62, tip: -0.5, wings: [beat[i], beat[i]], legs: [0.9 + 0.25 * Math.sin(i / 6 * T), 0.9 - 0.25 * Math.sin(i / 6 * T)], brow: -0.4, browUp: 0.03, eye: 1.12, beak: 0.35, bob: 0.03 * Math.sin(i / 6 * T), seed: i + 11 }; out.push(hen('flap' + i, { ...o, step: 0.058 }), hen('far' + i, { ...o, step: 0.095 })); }
  // Faces from behind cover
  out.push(hen('peek0', { wings: [1.9, 1.9], browUp: 0.03, brow: 0.28, tongue: true, beak: 0.5, tip: 0.05, roll: 0.1, seed: 20, step: 0.05 }), hen('peek1', { wings: [2.5, 2.0], browUp: 0.05, brow: -0.35, eye: 1.18, beak: 0.6, roll: -0.12, seed: 21, step: 0.05 }), hen('peek2', { wings: [0.3, 2.4], brow: 0.42, beak: 0.15, head: 0.25, roll: 0.06, seed: 22, step: 0.05 }), hen('peek3', { wings: [2.0, 2.5], browUp: 0.05, brow: -0.35, eye: 1.18, beak: 0.35, roll: 0.12, seed: 23, step: 0.05 }));
  out.push(hen('nosy0', { wings: [0.4, 0.4], browUp: 0.04, brow: -0.3, eye: 1.2, beak: 0.2, tip: 0.12, seed: 24, step: 0.036 }), hen('nosy1', { wings: [0.4, 0.4], browUp: 0.03, brow: 0.35, eye: 1.2, beak: 0.55, tip: 0.1, head: 0.2, roll: 0.05, seed: 25, step: 0.036 }));
  // Being hit
  const ouch = { wings: [1.8, 1.8], eye: 1.35, browUp: 0.09, brow: -0.5, beak: 0.7, dent: true, step: 0.05 };
  out.push(hen('ouch', { ...ouch, seed: 30 }), hen('flat0', { ...ouch, seed: 31, warp: press(0.3, 1.42) }), hen('flat1', { ...ouch, seed: 32, warp: press(0.22, 1.55) }), hen('tall', { ...ouch, dent: false, seed: 33, warp: press(1.32, 0.82) }));
  out.push(hen('cross0', { wings: [0.8, 0.8], sweep: [0.4, 0.4], brow: 0.62, browUp: -0.02, beak: 0.05, tip: 0.1, seed: 34, step: 0.05 }), hen('cross1', { wings: [0.95, 0.95], sweep: [0.4, 0.4], brow: 0.62, browUp: -0.02, beak: 0.5, roll: 0.08, legs: [0, -0.5], lift: [0, 0.1], seed: 35, step: 0.05 }));
  for (let i = 0; i < 4; i++) out.push(dog('dog' + i, i / 4 * T));
  out.push(dog('dogsad', 0, true), ghost('ghost0', 0), ghost('ghost1', 1));
  lumpSeed(5); out.push(new Model('crumb').clay(melt(0.2, ball([0, 0, 0], 0.5), ball([0.3, 0.2, 0.1], 0.35), ball([-0.2, -0.2, 0.25], 0.3)), CREAM, 0.25, { tint: 1, lumps: 0.05 }).finish({ floor: false }));
  out.push(new Model('feather').clay(melt(0.1, egg([0, 0, 0], [0.16, 0.5, 0.05]), stick([0, -0.4, 0], [0.04, -0.75, 0.04], 0.04)), CREAM, 0.1, { tint: 1, guess: [[-1, -1, -1], [1, 1, 1]] }).finish({ floor: false }));
  out.push(new Model('cork').clay(p => drum([0, 0, 0], 0.42 + p[1] * 0.08, 0.55, 0.1)(p), CORK, 0.16, { lumps: 0.02 }).finish({ floor: false }));
  out.push(new Model('puff').clay(melt(0.3, ball([0, 0, 0], 0.6), ball([0.45, 0.2, 0.1], 0.42), ball([-0.45, 0.1, 0.2], 0.4), ball([0.05, 0.5, 0], 0.4), ball([0.1, -0.3, 0.3], 0.4)), hex(0xf2ece0), 0.16, { lumps: 0.06, k: 7 }).finish({ floor: false }));
  out.push(new Model('drop').clay(egg([0, 0, 0], [0.3, 0.5, 0.3]), hex(0x8fc4d8), 0.2, { guess: [[-1, -1, -1], [1, 1, 1]] }).finish({ floor: false }));
  return out;
}

// A shaggy old sheepdog who can't see out from under its fringe.
function dog(name, a, sad = false) {
  lumpSeed(40 + a * 3); const m = new Model(name), yaw = turn(0, 1.1, 0), s = Math.sin(a), W = f => place(f, yaw), WHITE = hex(0xeee6d6), GREY = hex(0x7d858c), y = sad ? -0.1 : 0.03 * Math.abs(Math.cos(a));
  const shag = f => p => f(p) + 0.022 * Math.sin(p[0] * 22 + p[1] * 5) * Math.sin(p[1] * 9 + p[2] * 20);
  m.clay(W(shag(melt(0.18, egg([0, 0.55 + y, -0.3], [0.31, 0.29, 0.4]), egg([0, 0.6 + y, 0.12], [0.3, 0.31, 0.34])))), p => { const q = Math.cos(1.1) * p[2] + Math.sin(1.1) * p[0]; return q < -0.05 ? GREY : WHITE; }, 0.055, { lumps: 0.012 });
  const h = turn(sad ? 0.5 : 0.05 * Math.cos(2 * a), -0.7, sad ? 0.15 : 0), N = f => W(place(f, h, [0, 0, 0], [0, 0.86 + y - (sad ? 0.08 : 0), 0.42]));
  m.clay(N(shag(melt(0.1, egg([0, 0.02, 0], [0.24, 0.22, 0.24]), egg([0, -0.06, 0.2], [0.13, 0.11, 0.17])))), WHITE, 0.05, { lumps: 0.01 });
  m.clay(N(shag(melt(0.06, egg([-0.1, 0.12, 0.17], [0.12, 0.1, 0.08]), egg([0.1, 0.12, 0.17], [0.12, 0.1, 0.08]), egg([0, 0.17, 0.12], [0.16, 0.09, 0.12])))), hex(0xf8f2e4), 0.045, { lumps: 0.008 });
  for (const q of [-1, 1]) m.clay(N(shag(place(egg([0, -0.12, 0], [0.07, 0.17, 0.1]), turn(0, 0, q * (sad ? 0.1 : 0.4)), [0, 0, 0], [q * 0.22, 0.12, -0.02]))), GREY, 0.05, {});
  m.clay(N(egg([0, -0.02, 0.37], [0.065, 0.05, 0.05])), INK, 0.03, { lumps: 0 });
  if (!sad) m.clay(N(egg([0.03, -0.17, 0.27], [0.05, 0.09, 0.03])), hex(0xe07a86), 0.035, { lumps: 0 });
  else for (const q of [-1, 1]) { m.clay(N(egg([q * 0.09, 0.06, 0.25], [0.05, 0.06, 0.025])), hex(0xffffff), 0.028, { lumps: 0 }); m.clay(N(egg([q * 0.085, 0.045, 0.275], [0.03, 0.035, 0.015])), INK, 0.02, { lumps: 0 }); }
  [[-0.17, 0.2, s], [0.17, 0.2, -s], [-0.17, -0.5, -s], [0.17, -0.5, s]].forEach(([x, z, k]) => m.clay(W(shag(place(melt(0.05, stick([0, 0, 0], [0, -0.3 - (sad ? -0.1 : 0), 0], 0.1, 0.085), egg([0, -0.32 + (sad ? 0.1 : 0), 0.05], [0.1, 0.07, 0.13])), turn(sad ? 0 : k * 0.45, 0, 0), [0, 0, 0], [x, 0.38, z]))), WHITE, 0.055, {}));
  m.clay(W(shag(stick([0, 0.66 + y, -0.66], sad ? [0, 0.25, -0.85] : [0.12 * s, 1.0 + y, -0.95], 0.09, 0.07))), WHITE, 0.055, {});
  return m.finish();
}
// The same dog under a bedsheet.
function ghost(name, k) {
  lumpSeed(60 + k); const m = new Model(name), yaw = turn(0, 0.9, 0), W = f => place(f, yaw), fold = p => 0.035 * Math.sin(Math.atan2(p[0], p[2] + 0.1) * 9 + k * 2) * Math.max(0, 0.9 - p[1]);
  const f = melt(0.25, egg([0, 0.55, -0.15], [0.46, 0.5, 0.66]), egg([0, 0.86, 0.35], [0.3, 0.32, 0.33]), box2([0, 0.2, -0.1], [0.5, 0.17, 0.68]));
  m.clay(W(p => f(p) + fold(p)), hex(0xe9eef0), 0.06, { lumps: 0.01 });
  for (const q of [-1, 1]) m.clay(W(egg([q * 0.12, 0.9, 0.66], [0.06, 0.085, 0.03])), INK, 0.035, { lumps: 0 });
  m.clay(W(egg([0, 0.74, 0.7], [0.05, 0.035, 0.03])), INK, 0.03, { lumps: 0 });
  m.clay(W(stick([0, 0.6, -0.75], [0.15 * (k ? 1 : -1), 0.95, -0.95], 0.08, 0.06)), hex(0xeee6d6), 0.055, {});
  return m.finish();
}
const box2 = (c, h) => p => { const x = Math.abs(p[0] - c[0]) - h[0] + 0.15, y = Math.abs(p[1] - c[1]) - h[1] + 0.15, z = Math.abs(p[2] - c[2]) - h[2] + 0.15; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - 0.15; };
