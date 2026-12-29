// The cast: hens in every pose, the sheepdog, and the small things that fly off them.
import { ball, egg, stick, drum, melt, turn, place, Model, hex, lumpSeed } from './clay.mjs';
import { HEN, H, DOG, D, joints, hen as henRig, dog as dogRig } from '../../apps/peck-and-cover/rig.js';
const CREAM = hex(0xf4ead8), COMB = hex(0xc8372d), BEAK = hex(0xe8a02c), LEG = hex(0xdf8a2a), INK = hex(0x1c1714), BROW = hex(0x4a2c1c), RED = hex(0xb93a2b), GREEN = hex(0x3f6b3c), RIM = hex(0xe9dcc0), CORK = hex(0xc99a63);
const rest = joints(), dogRest = joints(); henRig(HEN, rest, true); dogRig(DOG, dogRest, true);
// Hang a shape on a joint.
const hang = (f, m) => p => { const x = p[0] - m[3], y = p[1] - m[7], z = p[2] - m[11]; return f([m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z]); };
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// A hen facing +z, feet on the ground, standing at rest. apps/peck-and-cover/rig.js moves the joints; this only makes the clay.
function hen(name, step, seed) {
  lumpSeed(seed); const m = new Model(name), detail = step < 0.07, fine = Math.min(step, 0.04), put = (f, at, col, st, o = {}) => m.clay(hang(f, rest[at]), col, st, { ...o, bone: at });
  // One pear of clay for body, neck and head, with a tail pinched out of the back. The neck bends between two joints.
  let pear = melt(0.2, egg([0, 0.5, -0.02], [0.36, 0.31, 0.37]), stick([0, 0.6, 0.02], [0, 0.9, 0.06], 0.22, 0.17));
  pear = melt(0.1, pear, stick([0, 0.62, -0.28], [0, 0.86, -0.5], 0.13, 0.05), stick([0, 0.6, -0.28], [0.13, 0.78, -0.5], 0.1, 0.045), stick([0, 0.6, -0.28], [-0.13, 0.78, -0.5], 0.1, 0.045));
  m.clay(melt(0.12, pear, ball([0, 0.86, 0.05], 0.2)), CREAM, step, { tint: 1, lumps: 0.009, k: 10, bone: p => [H.body, H.head, p[2] < -0.24 ? 0 : ease(0.62, 0.86, p[1])], dent: p => { if (p[2] < 0) return 0; const u = ((p[0] - 0.02) / 0.16) ** 2 + ((p[1] - 0.5) / 0.16) ** 2, d = p[2] - 0.4 + 0.17 * Math.sqrt(Math.max(0, 1 - u)); return (d + Math.hypot(d, 0.035)) / 2 * ease(2.2, 0.9, u); } });
  put(drum([0, 0, 0], 0.085, 0.1, 0.02), H.cork, CORK, step * 0.7, { lumps: 0, spare: true });
  for (const s of [-1, 1]) {
    const R = s > 0 ? 1 : 0, wing = p => CREAM.map(v => v * 0.9), len = 0.62;
    put(melt(0.06, egg([s * 0.03, -0.14, 0], [0.075, 0.2, 0.16]), stick([s * 0.03, -0.2, -0.04], [s * 0.04, -0.3, -0.17], 0.07, 0.04), stick([s * 0.03, -0.12, -0.06], [s * 0.04, -0.16, -0.23], 0.06, 0.035)), H.wingL + R, wing, step, { tint: 1, lumps: 0.005 });
    put(melt(0.07, stick([0, 0, 0.04], [s * len, 0, -0.02], 0.1, 0.06), stick([s * 0.14, 0, -0.06], [s * len * 0.92, 0, -0.2], 0.075, 0.045), stick([s * 0.1, 0, -0.1], [s * len * 0.6, 0, -0.27], 0.07, 0.04)), H.flyL + R, wing, step, { tint: 1, lumps: 0.005, spare: true });
    // Face: flat button eyes set wide, heavy eyebrows, a blunt beak
    put(egg([0, 0, 0], [0.09, 0.096, 0.056]), H.eyeL + R, hex(0xfffaf0), fine * 0.62, { lumps: 0, vary: 0 }); put(egg([-s * 0.014, -0.005, 0.05], [0.043, 0.047, 0.024]), H.eyeL + R, INK, fine * 0.5, { lumps: 0, vary: 0 });
    put(stick([-0.07, 0, 0], [0.07, 0, 0], 0.036, 0.03), H.browL + R, BROW, fine * 0.62, { lumps: 0.002 });
    // Legs in odd wellies
    if (detail) put(stick([0, 0.02, 0], [0, -0.16, 0], 0.036), H.legL + R, LEG, 0.045, { lumps: 0 });
    put(melt(0.05, stick([0, -0.15, 0], [0, -0.27, 0], 0.075, 0.07), egg([0, -0.29, 0.075], [0.085, 0.06, 0.15])), H.bootL + R, s < 0 ? RED : GREEN, step * 0.8, { lumps: 0.003 }); if (detail) put(drum([0, -0.13, 0], 0.088, 0.02, 0.018), H.bootL + R, RIM, 0.035, { lumps: 0 });
  }
  const ey = 0.92, by = ey - 0.075;
  put(melt(0.03, stick([0, 0, 0], [0, -0.02, 0.17], 0.07, 0.026)), H.beak, BEAK, fine * 0.75, { lumps: 0.002 }); put(stick([0, 0, 0], [0, -0.01, 0.12], 0.05, 0.022), H.jaw, hex(0xcf8420), fine * 0.75, { lumps: 0 });
  put(stick([0, 0, 0], [0.03, -0.08, 0.14], 0.032, 0.036), H.tongue, hex(0xe07a86), fine * 0.6, { lumps: 0, spare: true });
  put(melt(0.03, ball([0, by - 0.14, 0.21], 0.045), ball([0, by - 0.18, 0.21], 0.04)), H.head, COMB, fine * 0.75, { lumps: 0.003 });
  put(melt(0.035, stick([0, ey + 0.12, 0.12], [0, ey + 0.22, 0.15], 0.05, 0.045), stick([0, ey + 0.13, 0.03], [0, ey + 0.26, 0.02], 0.055, 0.05), stick([0, ey + 0.1, -0.07], [0, ey + 0.2, -0.12], 0.05, 0.042)), H.head, COMB, step * 0.7, { lumps: 0.004 });
  return m.finish();
}

export function cast() {
  const out = [hen('hen', 0.048, 1), hen('henfar', 0.095, 11), hen('hennear', 0.036, 24), dog('dog'), ghost('ghost', 0)];
  lumpSeed(5); out.push(new Model('crumb').clay(melt(0.2, ball([0, 0, 0], 0.5), ball([0.3, 0.2, 0.1], 0.35), ball([-0.2, -0.2, 0.25], 0.3)), CREAM, 0.25, { tint: 1, lumps: 0.05 }).finish({ floor: false }));
  out.push(new Model('feather').clay(melt(0.1, egg([0, 0, 0], [0.16, 0.5, 0.05]), stick([0, -0.4, 0], [0.04, -0.75, 0.04], 0.04)), CREAM, 0.1, { tint: 1, guess: [[-1, -1, -1], [1, 1, 1]] }).finish({ floor: false }));
  out.push(new Model('cork').clay(p => drum([0, 0, 0], 0.42 + p[1] * 0.08, 0.55, 0.1)(p), CORK, 0.16, { lumps: 0.02 }).finish({ floor: false }));
  out.push(new Model('puff').clay(melt(0.3, ball([0, 0, 0], 0.6), ball([0.45, 0.2, 0.1], 0.42), ball([-0.45, 0.1, 0.2], 0.4), ball([0.05, 0.5, 0], 0.4), ball([0.1, -0.3, 0.3], 0.4)), hex(0xf2ece0), 0.16, { lumps: 0.06, k: 7 }).finish({ floor: false }));
  out.push(new Model('drop').clay(egg([0, 0, 0], [0.3, 0.5, 0.3]), hex(0x8fc4d8), 0.2, { guess: [[-1, -1, -1], [1, 1, 1]] }).finish({ floor: false }));
  return out;
}

// A shaggy old sheepdog who can't see out from under its fringe.
function dog(name) {
  lumpSeed(40); const m = new Model(name), WHITE = hex(0xeee6d6), GREY = hex(0x7d858c), put = (f, at, col, st, o = {}) => m.clay(hang(f, dogRest[at]), col, st, { ...o, bone: at }), shag = f => p => f(p) + 0.022 * Math.sin(p[0] * 22 + p[1] * 5) * Math.sin(p[1] * 9 + p[2] * 20);
  put(shag(melt(0.18, egg([0, 0.55, -0.3], [0.31, 0.29, 0.4]), egg([0, 0.6, 0.12], [0.3, 0.31, 0.34]))), D.body, p => p[2] < -0.05 ? GREY : WHITE, 0.055, { lumps: 0.012 });
  put(shag(melt(0.1, egg([0, 0.02, 0], [0.24, 0.22, 0.24]), egg([0, -0.06, 0.2], [0.13, 0.11, 0.17]))), D.head, WHITE, 0.05, { lumps: 0.01 });
  put(shag(melt(0.06, egg([-0.1, 0.12, 0.17], [0.12, 0.1, 0.08]), egg([0.1, 0.12, 0.17], [0.12, 0.1, 0.08]), egg([0, 0.17, 0.12], [0.16, 0.09, 0.12]))), D.head, hex(0xf8f2e4), 0.045, { lumps: 0.008 });
  for (const q of [-1, 1]) put(shag(place(egg([0, -0.12, 0], [0.07, 0.17, 0.1]), turn(0, 0, q * 0.3), [0, 0, 0], [q * 0.22, 0.12, -0.02])), D.head, GREY, 0.05);
  put(egg([0, -0.02, 0.37], [0.065, 0.05, 0.05]), D.head, INK, 0.03, { lumps: 0 }); put(egg([0.03, -0.17, 0.27], [0.05, 0.09, 0.03]), D.tongue, hex(0xe07a86), 0.035, { lumps: 0 });
  for (const q of [-1, 1]) { put(egg([q * 0.09, 0.06, 0.25], [0.05, 0.06, 0.025]), D.eyes, hex(0xffffff), 0.028, { lumps: 0, spare: true }); put(egg([q * 0.085, 0.045, 0.275], [0.03, 0.035, 0.015]), D.eyes, INK, 0.02, { lumps: 0, spare: true }); }
  for (let i = 0; i < 4; i++) put(shag(melt(0.05, stick([0, 0, 0], [0, -0.3, 0], 0.1, 0.085), egg([0, -0.32, 0.05], [0.1, 0.07, 0.13]))), D.leg + i, WHITE, 0.055);
  put(shag(stick([0, 0, 0], [0, 0.34, -0.29], 0.09, 0.07)), D.tail, WHITE, 0.055); return m.finish();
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
