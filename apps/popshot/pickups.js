// Things to pick up: health, armour, ammo and guns. Some lie in set places and come back after a while, others are dropped by the fallen.
// In a duel the phone that started it keeps the list. The other asks it before taking anything, so nothing can be picked up twice.
import * as T from './vendor/three.js';
import { GUNS } from './rules.js';
import { lighter } from './solid.js';

const R = (a, b) => a + Math.random() * (b - a), $ = id => document.getElementById(id);
export const KINDS = { health: { name: 'Health', gives: 50, back: [16, 24], c: [.25, 1, .4] }, armour: { name: 'Armour', gives: 50, back: [24, 34], c: [.3, .65, 1] }, ammo: { name: 'Ammo', back: [26, 36], c: [1, .7, .2] }, gun: { name: 'Gun', back: [32, 45], c: [1, .5, .15] } };
/** How much of a hit armour takes, while there is any left. */
export const SOAK = .65;
/** Health comes back by itself only this far. The rest has to be found. */
export const MENDS = .6;
/** Shares a hit between armour and health: [armour left, what gets through]. */
export const shield = (armour, dmg) => { const s = Math.min(armour, dmg * SOAK); return [armour - s, dmg - s]; };
/** Spreads `n` places as far apart as they will go, against walls where there are some. The same every time, so they can be learnt. */
export function places(map, start, n) {
  const ok = map.spots.filter(s => s.wall > 0 && s.wall < 5 && Math.hypot(s.x - start[0], s.z - start[1]) > 3), all = ok.length > n * 4 ? ok : map.spots, out = [], far = s => Math.min(Math.hypot(s.x - start[0], s.z - start[1]) + 2, ...out.map(o => Math.hypot(s.x - o.x, s.z - o.z) + Math.abs(s.y - o.y)));
  while (out.length < n) { let best = all[0], top = -1; for (const s of all) { const v = far(s); if (v > top) { top = v; best = s; } } out.push(best); } return out;
}

/** g: what this needs from the game. See the call in app.js. */
export function makePickups(g) {
  const { me, arm, opts, game } = g, root = new T.Group(); g.scene.add(root); let list = [], slots = [], first = null, near = null, label = ''; const found = new Set(), guns = {};
  const on = () => game.on, duel = () => game.mode === 'duel', host = () => !duel() || g.net().hosting(), tell = m => { if (duel()) g.net().send({ t: 'p', ...m }); }, zed = () => game.mode === 'zombies';
  const box = (w, h, d, x, y, z, c) => { const i = new T.BoxGeometry(w, h, d), q = i.toNonIndexed(), a = new Float32Array(q.attributes.position.count * 3); q.deleteAttribute('uv'); q.translate(x, y, z); for (let k = 0; k < a.length; k += 3) a.set(c, k); q.setAttribute('color', new T.BufferAttribute(a, 3)); return q; };
  const green = [.03, .2, .07], white = [.8, .8, .74], steel = [.1, .11, .12], blue = [.05, .12, .24], olive = [.13, .15, .07], brass = [.6, .38, .1];
  const SHAPES = {
    health: [box(.4, .28, .2, 0, 0, 0, green), box(.42, .03, .22, 0, .05, 0, steel), box(.14, .03, .05, 0, .165, 0, steel), ...[-1, 1].flatMap(s => [box(.17, .055, .01, 0, -.03, s * .104, white), box(.055, .17, .01, 0, -.03, s * .104, white)])],
    // A plate carrier: two slabs, shoulder straps and three pouches
    armour: [box(.36, .34, .07, 0, -.02, -.07, blue), box(.36, .34, .06, 0, -.02, .07, blue), box(.26, .1, .065, 0, .2, -.07, blue), box(.26, .1, .055, 0, .2, .07, blue), ...[-1, 1].flatMap(s => [box(.065, .03, .2, s * .1, .255, 0, steel), box(.03, .12, .16, s * .175, -.08, 0, steel)]), ...[-.11, 0, .11].map(x => box(.09, .12, .035, x, -.1, -.12, steel)), box(.2, .04, .01, 0, .07, -.108, white)],
    ammo: [box(.34, .24, .2, 0, -.02, 0, olive), box(.36, .04, .22, 0, .11, 0, steel), box(.12, .03, .04, 0, .15, 0, steel), ...[-.09, -.045, 0, .045, .09].flatMap(x => [-1, 1].map(s => box(.022, .11, .012, x, -.02, s * .104, brass)))],
  };
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15, emissive: 0xffffff, emissiveIntensity: 1 }); paint.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * .28;'); };
  const forms = Object.fromEntries(Object.entries(SHAPES).map(([k, l]) => [k, T.mergeGeometries(l)]));
  const disc = new T.CylinderGeometry(.34, .34, 1.1, 20, 1, true); disc.translate(0, .55, 0); const glows = Object.fromEntries(Object.entries(KINDS).map(([k, { c }]) => [k, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(...c) } }, vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; varying float h; void main(){ gl_FragColor = vec4(c * pow(1. - h, 2.4) * .13, 1.); }' })]));
  let metal = null; const gunMat = () => { if (!metal) { const m = g.metal(); metal = m.clone(); const first = m.onBeforeCompile; metal.onBeforeCompile = s => { first(s); s.uniforms.uPaint = { value: 0 }; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .8 + vec3(.012, .01, .007);'); }; } return metal; }, gunForm = id => guns[id] ||= lighter(g.carry(id), .0045);
  let serial = 0; const wire = it => ({ do: 'put', n: it.n, k: it.k, x: it.x, y: it.y, z: it.z, id: it.id, full: !!it.full, life: it.life === Infinity ? 0 : it.life });
  /** Something new to find. In a duel the other phone hears about it. */
  const lay = (k, x, y, z, more) => { const it = put(k, x, y, z, { n: ++serial, ...more }); tell(wire(it)); return it; };
  function put(k, x, y, z, more = {}) {
    const o = new T.Group(), m = new T.Mesh(k === 'gun' ? gunForm(more.id) : forms[k], k === 'gun' ? gunMat() : paint), glow = new T.Mesh(disc, glows[k]); if (k === 'gun') m.scale.setScalar(1.15); m.position.y = .5; glow.renderOrder = 2; o.add(m, glow); o.position.set(x, y, z); root.add(o); const it = { k, x, y, z, o, m, glow, spin: R(0, 6), life: Infinity, ...more }; list.push(it); return it;
  }
  const lift = it => { root.remove(it.o); list = list.filter(q => q !== it); if (it.slot) { it.slot.wait = R(...KINDS[it.k].back); it.slot.it = null; } if (near === it) near = null; };
  const someGun = () => { const l = Object.keys(GUNS).filter(id => id !== opts.gun && !list.some(q => q.id === id)); return l[Math.floor(Math.random() * l.length)]; };
  const stock = s => { s.it = lay(s.k, s.x, s.y, s.z, { slot: s, ...(s.k === 'gun' ? { id: someGun(), full: true } : {}) }); };
  const wants = it => it.k === 'health' ? me.hp < g.maxHp() - .5 : it.k === 'armour' ? me.armour < 99.5 : it.k === 'ammo' ? g.ammo(true) > 0 : true;
  /** Takes it, or asks the phone in charge whether we may. */
  function claim(it) { if (!wants(it)) return; if (host()) { tell({ do: 'got', n: it.n, who: 'host' }); gain(it); } else if (!(it.asked > performance.now())) { it.asked = performance.now() + 600; tell({ do: 'ask', n: it.n }); } }
  const gain = it => it.k === 'gun' ? arm2(it) : take(it);
  function take(it) {
    const K = KINDS[it.k], say = (v, n) => g.pop(n, v, 0);
    if (it.k === 'health') { const was = me.hp; me.hp = Math.min(g.maxHp(), me.hp + K.gives); say(Math.round(me.hp - was), 'Health'); g.sound('mend', { gain: .7 }); }
    else if (it.k === 'armour') { const was = me.armour; me.armour = Math.min(100, me.armour + K.gives); say(Math.round(me.armour - was), 'Armour'); g.sound('strap', { gain: .8 }); }
    else if (it.k === 'ammo') { const n = g.ammo(); say(n, 'Rounds'); g.sound('strap', { gain: .6 }); g.sound('coins', { gain: .25 }); }
    lift(it);
  }
  /** Swaps the gun in hand for the one on the floor, and leaves the old one there. */
  function use() { if (!near || me.dead) return false; claim(near); return true; }
  function arm2(it) {
    const { id, full } = it, old = opts.gun, was = found.has(old); first ||= old; lift(it); if (full) found.add(id); else if (id !== old) found.delete(id);
    const left = zed() ? g.zed().give(id, it.bag) : (g.arms(id), id === old ? null : { id: old }); if (left) { const d = { ...left, full: was, life: 30 }; if (host()) lay('gun', it.x, it.y, it.z, d); else tell({ do: 'leave', x: it.x, y: it.y, z: it.z, id: d.id, full: was }); } if (duel()) g.net().dressed(); arm.rxv += 1.4; g.sound('raise', { gain: .7 }); g.banner(GUNS[id].name, full ? 'Every part fitted' : 'Yours for now');
  }
  return {
    found, use, on, take, put, claim, get list() { return list; },
    begin(map, start) { this.end(); me.armour = 0; if (!on() || !host()) return; serial = 0; const kinds = ['gun', 'health', 'armour', 'gun', 'health', ...(zed() ? ['ammo'] : ['armour'])], at = places(map, start, kinds.length); slots = at.map((p, i) => ({ x: p.x, y: p.y, z: p.z, k: kinds[i], wait: 0 })); slots.forEach(stock); },
    /** Clears up, and gives back the gun they came with. */
    end() { [...list].forEach(q => { q.slot = null; lift(q); }); slots = []; near = null; me.armour = 0; found.clear(); if (first && game.mode !== 'zombies' && opts.gun !== first) g.arms(first); first = null; $('takeGun').hidden = true; label = ''; },
    /** In a duel: everything lying about, for a phone that has just finished loading. */
    share() { for (const it of list) tell(wire(it)); },
    /** In a duel: what was found goes when its owner falls. */
    forfeit() { const f = first; first = null; found.clear(); if (f) g.arms(f); return !!f; },
    /** In a duel: word from the other phone. Nothing in it is taken on trust. */
    hear(m) {
      const it = list.find(q => q.n === m.n), fine = [m.x, m.y, m.z].every(v => Number.isFinite(v) && Math.abs(v) < 80);
      if (host()) { if (m.do === 'ask' && it) { tell({ do: 'got', n: it.n, who: 'guest' }); lift(it); } else if (m.do === 'leave' && fine && GUNS[m.id] && list.length < 20) lay('gun', m.x, m.y, m.z, { id: m.id, full: !!m.full, life: 30 }); }
      else if (m.do === 'put' && fine && KINDS[m.k] && (m.k !== 'gun' || GUNS[m.id]) && !it && list.length < 30) put(m.k, m.x, m.y, m.z, { n: m.n, id: m.id, full: !!m.full, life: m.life > 0 ? m.life : Infinity });
      else if (m.do === 'got' && it) { if (m.who === 'guest' && !me.dead) gain(it); else lift(it); }
    },
    /** Someone fell here. Now and then they leave something, and more often what you are short of. */
    fell(q) {
      if (!on() || !host()) return; const r = Math.random(), low = !duel() && me.hp < g.maxHp() * .6, p = duel() ? .4 : zed() ? low ? .13 : .07 : low ? .4 : .25; if (r > p || list.length > 14) return; const s = map2(q), k = low && Math.random() < .7 ? 'health' : ['health', 'armour', zed() ? 'ammo' : 'armour', 'gun'][Math.floor(Math.random() * 4)]; if (s) lay(k, s.x, s.y, s.z, { life: 20, ...(k === 'gun' ? { id: someGun(), full: true } : {}) });
    },
    update(dt) {
      if (!on()) return; for (const s of slots) if (!s.it && (s.wait -= dt) <= 0 && (duel() || Math.hypot(s.x - me.p.x, s.z - me.p.z) > 2)) stock(s); let best = 1.35; near = null;
      for (const it of [...list]) { it.life -= dt; if (it.life <= 0) { lift(it); continue; } it.spin += dt * 1.5; it.m.rotation.y = it.spin; it.m.position.y = .52 + Math.sin(it.spin * 1.7) * .05; it.o.visible = it.life > 5 || it.life % .5 > .16; const d = Math.hypot(it.x - me.p.x, it.z - me.p.z); it.glow.visible = d > 1.6; if (me.dead || Math.abs(it.y - me.p.y) > 1.5) continue; if (it.k === 'gun') { if (d < best) { best = d; near = it; } } else if (d < 1.05) claim(it); }
      const t = near && !me.dead ? `${near.id === opts.gun ? 'Swap for this' : 'Take the'} ${GUNS[near.id].name}` : ''; if (t !== label) { label = t; $('takeGun').hidden = !t; $('takeName').textContent = t; }
    },
    /** Makes every gun ahead of time, so that none has to be made in the middle of a fight. */
    warm(v) { if (v) { Object.keys(GUNS).forEach(gunForm); ['health', 'gun'].forEach((k, i) => put(k, me.p.x + i, me.p.y, me.p.z - 3, { id: 'l85' })); } else [...list].forEach(lift); },
  };
  function map2(q) { const n = g.map().near(q.p.x, q.p.y, q.p.z); return n && Math.abs(n.y - q.p.y) < 1 ? n : null; }
}
