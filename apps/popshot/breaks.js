// Scenery that comes apart: crates, jars, stools, stalls and the machines in the arcade. The places are a few big baked meshes, so breaking
// something means folding its own triangles away, taking its blocks out of the list that stops people and bullets, and throwing pieces about.
// Everything is whole again when the next game starts.
import * as T from './vendor/three.js';

const R = (a, b) => a + Math.random() * (b - a), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), MOST = 190;
const WOOD = [[.3, .2, .12], [.22, .145, .085], [.36, .26, .16]], GLASS = [[.5, .62, .66], [.36, .48, .52], [.7, .82, .85]], CLAY = [[.4, .2, .115], [.33, .16, .09], [.58, .5, .4]], METAL = [[.3, .32, .34], [.14, .15, .16]], COIN = [[.6, .4, .15], [.72, .5, .2]], PLUSH = [[.42, .27, .07], [.42, .5, .5], [.055, .16, .165], [.09, .17, .3], [.5, .44, .33]], CAB = [[.035, .06, .11], [.13, .06, .12], [.055, .16, .165], [.03, .03, .033], [.05, .05, .055]];
/**
 * hp: how much it takes. glass: how much its glass takes first; after that it is dark but still standing. bits: [how many, colours, long, wide, thick].
 * dust: the cloud it leaves. `stays`: only its glass breaks.
 */
const KINDS = {
  crate: { hp: 150, bits: [[13, WOOD, .5, .11, .035], [9, WOOD, .2, .05, .03]], sound: ['splinter'], dust: [.42, .29, .16] },
  bench: { hp: 120, bits: [[9, WOOD, .7, .09, .03], [3, METAL, .3, .05, .05]], sound: ['splinter'], dust: [.3, .22, .14] },
  stall: { hp: 340, bits: [[20, WOOD, .7, .12, .045], [12, CLAY, .16, .13, .03]], sound: ['splinter', 'smash'], dust: [.6, .3, .1] },
  stool: { hp: 55, bits: [[2, METAL, .26, .26, .03], [1, METAL, .5, .04, .04], [4, CAB, .12, .1, .04]], sound: ['metal', 'thud'], dust: [.3, .3, .3] },
  jars: { hp: 38, bits: [[26, CLAY, .17, .13, .025]], sound: ['smash', 'wall'], dust: [.6, .45, .3] },
  pot: { hp: 30, bits: [[11, CLAY, .12, .1, .022], [8, [[.08, .055, .035]], .07, .06, .05], [6, [[.09, .15, .04]], .12, .05, .01]], sound: ['smash', 'wall'], dust: [.3, .2, .12] },
  sacks: { hp: 90, bits: [[9, [[.44, .35, .23], [.36, .28, .18]], .3, .22, .02], [10, [[.5, .3, .06], [.16, .2, .4], [.5, .14, .2]], .09, .08, .05]], sound: ['thud', 'wall'], dust: [.75, .42, .12] },
  bandit: { hp: 95, bits: [[7, CAB, .2, .16, .03], [5, METAL, .12, .05, .04], [12, COIN, .035, .035, .007]], sound: ['metal', 'coins'], dust: [.3, .3, .3], sparks: true },
  cabinet: { hp: 300, glass: 110, bits: [[12, CAB, .55, .3, .025], [8, CAB, .2, .14, .1], [7, METAL, .2, .07, .05], [12, COIN, .035, .035, .007]], shards: [14, .1], sound: ['splinter', 'metal', 'coins'], dust: [.25, .25, .26], sparks: true },
  teller: { hp: 340, glass: 60, bits: [[12, CAB, .5, .25, .03], [6, COIN, .3, .05, .04], [10, COIN, .035, .035, .007]], shards: [22, .14], sound: ['splinter', 'metal', 'coins'], dust: [.25, .25, .26], sparks: true },
  grabber: { hp: 320, glass: 55, bits: [[8, CAB, .45, .3, .03], [8, METAL, .4, .04, .04], [18, PLUSH, .15, .14, .13]], shards: [26, .15], sound: ['metal', 'thud'], dust: [.25, .25, .28], sparks: true },
  penny: { hp: 1e9, glass: 80, stays: true, bits: [], shards: [34, .16], coins: 40, sound: [] },
};

/** g: what this needs from the game. See the call in app.js. */
export function makeBreaks(g) {
  let list = [], whole = [], halo = null, haloWas = null, later = [];
  /* ---------- pieces ---------- */
  const unit = new T.BoxGeometry(1, 1, 1), n = unit.attributes.position.count, shade = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const y = unit.attributes.normal.getY(i), x = unit.attributes.normal.getX(i), k = y > .5 ? 1 : y < -.5 ? .38 : Math.abs(x) > .5 ? .7 : .55; shade.set([k, k, k], i * 3); } unit.setAttribute('color', new T.BufferAttribute(shade, 3));
  const mesh = new T.InstancedMesh(unit, new T.MeshBasicMaterial({ vertexColors: true }), MOST), bits = [], o = new T.Object3D(), tone = new T.Color(), top = new T.Color(), side = new T.Color(); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); let next = 0, moving = false, stale = false;
  const put = (i, b) => { if (b) { o.position.copy(b.p); o.rotation.copy(b.r); o.scale.set(...b.s); } else o.scale.setScalar(0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); };
  const wipe = () => { for (let i = 0; i < MOST; i++) { bits[i] = null; put(i); mesh.setColorAt(i, tone.setRGB(1, 1, 1)); } next = 0; moving = false; mesh.visible = false; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; }; wipe(); g.scene.add(mesh);
  /** Throws one piece out of a box. */
  function fling(t, colours, l, w, h, dir, hard) {
    const { lo, hi } = t, p = V(R(lo[0], hi[0]), R(lo[1], hi[1]), R(lo[2], hi[2])), mid = V((lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2), out = p.clone().sub(mid).setY(0).normalize(), k = R(.7, 1.25), c = colours[Math.floor(Math.random() * colours.length)], b = { p, r: new T.Euler(R(0, 6), R(0, 6), R(0, 6)), s: [l * k, h, w * R(.75, 1.2)], v: out.multiplyScalar(R(.5, 2.2) * hard).add(V(dir.x * R(.2, 2.4) * hard, R(.6, 3.4) * hard, dir.z * R(.2, 2.4) * hard)), w: V(R(-9, 9), R(-6, 6), R(-9, 9)), floor: t.floor + h / 2 + R(0, .012), still: false };
    const i = next; next = (next + 1) % MOST; bits[i] = b; const m = R(.8, 1.2) * t.light; mesh.setColorAt(i, tone.setRGB(...c.map((v, q) => v * m * t.tint[q]))); mesh.instanceColor.needsUpdate = true; moving = mesh.visible = true;
  }
  /* ---------- the big meshes ---------- */
  /** Folds away a run of corners (an index) or flattens them (positions), and keeps a copy. */
  function fold(attr, at, n) { if (!attr || !n) return null; const a = attr.array, k = attr.itemSize, was = a.slice(at * k, (at + n) * k); if (k === 1) a.fill(a[at], at, at + n); else for (let i = at; i < at + n; i++) a.copyWithin(i * k, at * k, at * k + k); touch(attr, at * k, n * k); return { attr, at: at * k, was }; }
  const touch = (attr, at, n) => { attr.addUpdateRange?.(at, n); attr.needsUpdate = true; }, unfold = f => { f.attr.array.set(f.was, f.at); touch(f.attr, f.at, f.was.length); };
  function hide(t, what) { for (const [attr, at, n] of t[what]) { const f = fold(attr, at, n); if (f) t.folds.push(f); } }
  function dark(t) { if (!halo) return; g.lamps().forEach((l, i) => { if (Math.hypot(l.p[0] - t.mid[0], l.p[2] - t.mid[2]) < t.wide + .75) { const e = halo.instanceMatrix.array; for (let q = 0; q < 11; q++) e[i * 16 + q] *= .001; halo.instanceMatrix.needsUpdate = true; } }); }
  const api = {
    get list() { return list; }, mesh,
    /** A place has just been built. `meshes`: its plain surfaces by name, `F`: its fittings, `place`: the group they are all in. */
    enter(things, geo, F, place) {
      wipe(); later = []; whole = [...g.blocks()]; halo = place.children.find(m => m.name === 'halo') || null; haloWas = halo ? halo.instanceMatrix.array.slice() : null;
      list = things.map((q, i) => {
        const lo = [9e9, 9e9, 9e9], hi = lo.map(v => -v); for (const b of q.blocks) if (b.max[1] < 2.6) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.min[k]); hi[k] = Math.max(hi[k], b.max[k]); }
        const t = { i, kind: q.kind, K: KINDS[q.kind], blocks: q.blocks, lo, hi, body: [], bright: [], panes: [], folds: [], stage: 0, took: 0 };
        // Some sacks lie about with no block of their own.
        if (lo[0] > 1e9) { const p = F.parts.slice(...q.pieces); for (let k = 0; k < 3; k++) { lo[k] = Math.min(...p.map(e => e.min[k])); hi[k] = Math.max(...p.map(e => e.max[k])); } }
        t.mid = lo.map((v, k) => (v + hi[k]) / 2); t.wide = Math.max(hi[0] - lo[0], hi[2] - lo[2]) / 2; t.floor = Math.max(0, ...whole.filter(b => b.max[1] <= lo[1] + .05 && b.min[0] < t.mid[0] && b.max[0] > t.mid[0] && b.min[2] < t.mid[2] && b.max[2] > t.mid[2]).map(b => b.max[1]));
        for (const b of q.blocks) { b.thing = t; if (b.mat && b.range) t.body.push([geo[b.mat].index, ...b.range]); }
        if (q.solid) { if (F.parts) for (const p of F.parts.slice(...q.pieces)) t.body.push([p.index, p.o, p.n]); if (F.glow) { t.bright.push([F.glow.attributes.position, ...q.glow]); t.panes.push([F.glass.attributes.position, ...q.glass]); } }
        return t;
      });
    },
    /** Everything whole again. */
    mend() { later = []; for (const t of list) { t.folds.forEach(unfold); t.folds = []; t.stage = 0; t.took = 0; } const B = g.blocks(); B.length = 0; B.push(...whole); if (halo) { halo.instanceMatrix.array.set(haloWas); halo.instanceMatrix.needsUpdate = true; } if (mesh.visible) wipe(); g.shadows(); },
    /** Something hit this block. */
    hit(b, dmg, at, dir) { const t = b?.thing; if (!t || t.stage > 1) return; t.took += dmg; if (t.K.glass && !t.stage && t.took >= t.K.glass) { api.smash(t, 1, dir); g.tell(t.i, 1); } if (t.took >= t.K.hp) { api.smash(t, 2, dir); g.tell(t.i, 2); } },
    /** Word from the other phone in a duel. */
    heard(m) { const t = list[m.i]; if (t && (m.s === 1 || m.s === 2) && t.stage < m.s && !(t.K.stays && m.s > 1)) api.smash(t, m.s, V()); },
    smash(t, stage, dir = V()) {
      if (t.stage >= stage) return; const K = t.K, mid = V(...t.mid), at = { at: t.mid, echo: .3 }; if (stage > 1 && K.glass && !t.stage) api.smash(t, 1, dir); t.stage = stage; const l = g.light(t.mid[0], t.mid[2], top, side), m = Math.max(l.r, l.g, l.b, .001); t.light = Math.min(1.05, Math.max(.12, m)); t.tint = [l.r / m, l.g / m, l.b / m];
      if (stage === 1) { g.shake(t.mid, .2);
        hide(t, 'panes'); if (K !== KINDS.grabber) { if (!K.stays) hide(t, 'bright'); dark(t); } if (K.stays) g.sound('coins', { ...at, gain: 1 }); g.sound('smash', { ...at, gain: 1.2 });
        for (let i = 0; i < K.shards[0]; i++) fling({ ...t, lo: [t.lo[0], t.hi[1] * .45, t.lo[2]], hi: [t.hi[0], t.hi[1] * .85, t.hi[2]] }, GLASS, K.shards[1], K.shards[1] * .7, .006, dir, .8); for (let i = 0; i < (K.coins || 0); i++) fling({ ...t, lo: [t.lo[0], .8, t.lo[2]], hi: [t.hi[0], 1, t.hi[2]] }, COIN, .036, .036, .007, dir, .7);
        g.sparks(mid.clone().setY(t.hi[1] * .68), K.sparks ? 3 : 1); return;
      }
      g.shake(t.mid, Math.min(.8, .3 + K.hp / 700)); hide(t, 'body'); hide(t, 'bright'); const B = g.blocks(); for (const b of t.blocks) { const i = B.indexOf(b); if (i >= 0) B.splice(i, 1); } const e = .06; g.marks(t.lo.map(v => v - e), t.hi.map(v => v + e));
      for (const [n, c, l, w, h] of K.bits) for (let i = 0; i < n; i++) fling(t, c, l, w, h, dir, 1); g.dust(t.lo, t.hi, K.dust, t.light); if (K.sparks) g.sparks(mid, 4); K.sound.forEach((s, i) => g.sound(s, { ...at, gain: i ? .8 : 1.3, delay: i * .03 })); stale = true;
      // Whatever stood on top comes down with it.
      for (const q of list) if (q.stage < 2 && q !== t && Math.abs(q.lo[1] - t.hi[1]) < .06 && q.mid[0] > t.lo[0] && q.mid[0] < t.hi[0] && q.mid[2] > t.lo[2] && q.mid[2] < t.hi[2]) { q.floor = t.floor; later.push([.12, q]); }
    },
    update(dt) {
      if (stale) { stale = false; g.shadows(); } if (later.length) { later = later.filter(e => { e[0] -= dt; if (e[0] > 0) return true; api.smash(e[1], 2); return false; }); }
      if (!moving) return; moving = false; for (let i = 0; i < MOST; i++) {
        const b = bits[i]; if (!b || b.still) continue; moving = true; b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt;
        if (b.p.y < b.floor && b.v.y < 0) { b.p.y = b.floor; if (b.v.y < -1.6) { b.v.y *= -.28; b.v.x *= .55; b.v.z *= .55; b.w.multiplyScalar(.5); } else { b.v.set(0, 0, 0); b.still = true; b.r.x = Math.round(b.r.x / Math.PI) * Math.PI + R(-.05, .05); b.r.z = Math.round(b.r.z / Math.PI) * Math.PI + R(-.05, .05); } } put(i, b);
      } mesh.instanceMatrix.needsUpdate = true;
    },
    warm(v) { mesh.visible = v; },
  };
  return api;
}
