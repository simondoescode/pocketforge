// The five killstreaks: what they look like and what they do. rules.js says how many kills each one takes.
import * as T from './vendor/three.js';
import { STREAKS, earned, upNext } from './rules.js';

const R = (a, b) => a + Math.random() * (b - a), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), byId = Object.fromEntries(STREAKS.map(s => [s.id, s]));
const paint = (g, r, gr, b) => { g = g.index ? g.toNonIndexed?.() || g : g; const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([r, gr, b], i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
const box = (w, h, d, x, y, z, c) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return paint(g, ...c); };

/** g: what the streaks need from the game. See the call in app.js. */
export function makeStreaks(g) {
  const s = { row: 0, ready: [], lights: 0, dark: 0, boost: false, crate: null, gull: null, tide: null };
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .1, emissive: 0x2a2118, emissiveIntensity: .6 });
  // Crate: planks, steel corners, a painted stripe, and a soft column of light so it can be found
  const wood = [.3, .19, .09], steel = [.16, .17, .18], cr = [box(.62, .46, .46, 0, .25, 0, wood)]; for (const x of [-.3, .3]) for (const z of [-.22, .22]) cr.push(box(.06, .5, .06, x, .25, z, steel)); for (const y of [.03, .47]) for (const z of [-.225, .225]) cr.push(box(.66, .055, .04, 0, y, z, steel)); cr.push(box(.635, .09, .475, 0, .27, 0, [.75, .42, .06])); for (const x of [-.15, .15]) cr.push(box(.02, .47, .47, x, .25, 0, [.12, .07, .03]));
  const crate = new T.Group(); crate.add(new T.Mesh(T.mergeGeometries(cr), mat)); const colG = new T.CylinderGeometry(.34, .34, 2.6, 24, 1, true); colG.translate(0, 1.6, 0);
  crate.add(new T.Mesh(colG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(vec3(1., .62, .2) * pow(1. - h, 1.6) * .38, 1.); }' }))); crate.visible = false; g.scene.add(crate);
  // A wind-up seagull made of tin
  const tin = [.62, .65, .68], bodyG = new T.LatheGeometry([[0, -.19], [.03, -.17], [.062, -.09], [.074, 0], [.066, .09], [.04, .15], [.03, .17], [0, .19]].map(q => new T.Vector2(...q)), 14); bodyG.rotateX(-Math.PI / 2); const head = new T.SphereGeometry(.046, 14, 10); head.translate(0, .045, -.17); const beak = new T.CylinderGeometry(.001, .015, .07, 8); beak.rotateX(-Math.PI / 2); beak.translate(0, .038, -.235);
  const gull = new T.Group(), shine = new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .7, emissive: 0x20262c }), wing = side => { const p = new T.Group(), w = [box(.24, .008, .13, side * .13, 0, .01, tin), box(.2, .008, .085, side * .33, .004, .03, tin), box(.09, .009, .05, side * .45, .006, .045, [.1, .1, .11])]; p.add(new T.Mesh(T.mergeGeometries(w), shine)); p.position.set(side * .05, .03, 0); return p; };
  const wl = wing(-1), wr = wing(1), eyes = [-1, 1].map(q => { const e = new T.SphereGeometry(.011, 8, 6); e.translate(q * .036, .058, -.195); return paint(e, 1, .25, .05); }); const key = [box(.008, .05, .012, 0, .1, .04, [.7, .45, .1]), box(.008, .03, .05, 0, .135, .04, [.7, .45, .1])];
  const flat = q => { const o = q.index ? q.toNonIndexed() : q; o.deleteAttribute('uv'); return o; }; const all = [paint(bodyG, ...tin), paint(head, .75, .77, .78), paint(beak, .85, .45, .06), ...eyes, ...key, box(.11, .008, .1, 0, .01, .22, tin)]; gull.add(new T.Mesh(T.mergeGeometries(all), shine), wl, wr); gull.scale.setScalar(1.25); gull.visible = false; g.scene.add(gull);
  // The sea, let in for a few seconds
  const sea = new T.Mesh(new T.PlaneGeometry(1, 1, 28, 72), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { uT: { value: 0 }, front: { value: -99 }, deep: { value: 0 }, dim: { value: 1 } },
    vertexShader: `uniform float uT, front, deep; varying vec3 w; varying float crest, h; void main(){ vec4 p = modelMatrix * vec4(position, 1.); float d = front - p.z + sin(p.x * 1.7 + uT) * .25 + sin(p.x * 4.1) * .1; crest = exp(-pow((d - .55) / .42, 2.)) * step(.02, deep); h = deep * smoothstep(0., 1.5, d) + crest * .5 * min(1., deep * 2.); p.y += h + (sin(p.x * 2.3 + uT * 3.) + sin(p.z * 3.1 - uT * 4.2 + p.x)) * .022 * smoothstep(0., .3, h); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform float uT, dim; varying vec3 w; varying float crest, h; float r(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(r(i), r(i + vec2(1, 0)), f.x), mix(r(i + vec2(0, 1)), r(i + vec2(1, 1)), f.x), f.y); }
    void main(){ if (h < .015) discard; vec2 q = w.xz; float a = n(q * 3. + vec2(uT * .7, -uT * 1.6)), b = n(q * 8. - vec2(uT * .9, uT * 2.)), foam = smoothstep(.52, .8, a * .6 + b * .5 + crest * .55); vec3 N = normalize(cross(dFdx(w), dFdy(w))), E = normalize(cameraPosition - w); float fr = pow(1. - abs(dot(N, E)), 2.); vec3 c = mix(vec3(.012, .06, .075), vec3(.12, .26, .3), fr) + vec3(1., .6, .3) * pow(max(0., n(q * vec2(2.2, 7.) + uT) - .62), 1.) * .5; c = mix(c, vec3(.62, .72, .72), foam * .8); gl_FragColor = vec4(c * dim, .93);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); sea.rotation.x = -Math.PI / 2; sea.visible = false; sea.frustumCulled = false; sea.renderOrder = 4; g.scene.add(sea);

  const ghost = gull.clone(); ghost.visible = false; g.scene.add(ghost); let ghostT = 0;
  const take = () => { s.ready.pop(); };
  /** Free floor a few steps ahead of the player, in plain sight. */
  function clearSpot() {
    const H = g.hall(), me = g.me; let best = null; for (let i = 0; i < 160; i++) { const a = me.yaw + R(-.9, .9), d = R(2.6, 6), x = me.p.x - Math.sin(a) * d, z = me.p.z - Math.cos(a) * d; if (x < H.x0 + .8 || x > H.x1 - .8 || z < H.z0 + .8 || z > H.z1 - .8) continue; if (g.blocks().some(b => b.max[1] > .1 && b.min[1] < 2 && x > b.min[0] - .7 && x < b.max[0] + .7 && z > b.min[2] - .7 && z < b.max[2] + .7)) continue; best ||= [x, z]; if (g.clear(V(me.p.x, .5, me.p.z), V(x, .5, z))) return [x, z]; }
    return best || [me.p.x, me.p.z];
  }
  const living = () => g.people().filter(q => !q.dead);
  const DO = {
    lights() { s.lights = byId.lights.secs; g.sound('spot', { gain: .7 }); },
    dark() { s.dark = byId.dark.secs; g.sound('powerdown', { gain: .9, echo: .4 }); },
    crate(spot) { const [x, z] = spot || clearSpot(); s.crate = { t: 0, v: 0, down: false }; crate.position.set(x, g.hall().h - .6, z); crate.rotation.y = R(0, 6); crate.visible = true; g.sound('whoosh', { gain: .6 }); },
    gull() { s.gull = { p: V(g.me.p.x, g.me.p.y + 1.9, g.me.p.z), v: V(0, 1, 0), t: 0, who: null, cry: .1 }; gull.visible = true; },
    tide(theirs) { const H = g.hall(); s.tide = { t: -byId.tide.secs, siren: 0, hit: new Set(), theirs: theirs === true }; sea.scale.set(H.x1 - H.x0, H.z1 - H.z0, 1); sea.position.set((H.x0 + H.x1) / 2, .005, (H.z0 + H.z1) / 2); sea.visible = true; },
  };
  return Object.assign(s, {
    next: () => upNext(s.row), top: () => s.ready[s.ready.length - 1],
    /** One more kill with your own gun. */
    kill() { const e = earned(++s.row); if (e) { s.ready.push(e); g.banner(e.name, 'Ready to use', true); g.sound('earned', { gain: .7 }); } },
    use() { const e = s.ready[s.ready.length - 1]; if (!e || (e.id === 'crate' && s.crate) || (e.id === 'gull' && s.gull) || (e.id === 'tide' && s.tide)) return false; take(); g.banner(e.name, e.does); if (e.id === 'dark') s.blind = false; DO[e.id](); g.used(e.id, crate.position.x, crate.position.z); return true; },
    /** The other player used one. Their gull arrives with their position instead. */
    theirs(id, x, z) { const e = byId[id]; if (!e) return; if (id !== 'gull') g.banner(e.name, { lights: 'They can see you through walls', dark: 'They can see you. You can’t see them', crate: 'It’s theirs unless you get there first', tide: 'A wave is coming. Get off the floor' }[id]); if (id === 'dark') { s.blind = true; DO.dark(); } if (id === 'crate') DO.crate([x, z]); if (id === 'tide') DO.tide(true); if (id === 'lights') g.sound('spot', { gain: .7 }); },
    taken(told) { if (!s.crate) return; s.crate = null; crate.visible = false; if (told) g.banner('They took it', 'Every part, and 160 health'); },
    downed() { if (!s.gull) return; g.sparks(s.gull.p); g.sound('zap', { at: s.gull.p.toArray(), gain: .8, echo: .2 }); s.gull = null; gull.visible = false; g.banner('Tin Gull', 'Shot down'); },
    ghost(p, dt) { ghost.visible = !!p && !s.shotGhost; if (!p) { s.shotGhost = false; return; } ghostT += dt; if (ghostT % 1.5 < dt) g.sound('gull', { at: p.toArray(), gain: .9, echo: .35 }); const k = 1 - Math.exp(-dt * 18); if (ghost.position.distanceTo(p) > 3) ghost.position.copy(p); const dx = p.x - ghost.position.x, dz = p.z - ghost.position.z; if (Math.hypot(dx, dz) > .02) ghost.rotation.y = Math.atan2(-dx, -dz); ghost.position.lerp(p, k); const f = Math.sin(ghostT * 17) * .6; ghost.children[1].rotation.z = -f; ghost.children[2].rotation.z = f; },
    hitGhost(o, d, far) { if (!ghost.visible) return false; const t = V().copy(ghost.position).sub(o).dot(d); if (t < 0 || t > far || V().copy(o).addScaledVector(d, t).distanceTo(ghost.position) > .26) return false; s.shotGhost = true; ghost.visible = false; g.sparks(ghost.position); g.sound('zap', { at: ghost.position.toArray(), gain: 1, echo: .2 }); g.banner('Tin Gull', 'You shot it down'); return true; },
    /** Shows everything once while loading, so nothing has to be prepared in the middle of a fight. */
    warm(on) { crate.visible = gull.visible = sea.visible = on; g.people().forEach(q => q.seen(on)); },
    died() { s.row = 0; s.boost = false; },
    reset() { Object.assign(s, { row: 0, ready: [], lights: 0, dark: 0, boost: false, crate: null, gull: null, tide: null }); s.blind = s.shotGhost = false; crate.visible = gull.visible = ghost.visible = sea.visible = false; g.people().forEach(q => q.seen(false)); g.dim(1); s.level = 1; },
    update(dt, clock) {
      if (s.lights > 0) { s.lights -= dt; const on = s.lights > 0 && (s.lights > 1.2 || g.soft() || Math.sin(s.lights * 18) > -.2); g.people().forEach(q => q.seen(on && !q.dead)); }
      // Lamps stutter and die. Never more than three flashes a second, and none at all with softer flashes on.
      if (s.dark > 0 || (s.level ?? 1) < 1) { s.dark -= dt; const went = byId.dark.secs - s.dark, want = s.dark <= 0 ? 1 : 0; s.level = s.dark > 0 && went < .7 && !g.soft() ? (Math.sin(went * 18) > .1 ? .75 : .1) : s.level + (want - s.level) * (1 - Math.exp(-dt * 5)); if (s.dark <= 0 && s.level > .985) { s.level = 1; } if (s.dark <= 0 && s.dark + dt > 0) g.sound('powerup', { gain: .7, echo: .3 }); g.dim(s.level, s.blind); }
      if (s.crate) {
        const c = s.crate; c.t += dt; if (!c.down) { c.v += 9.8 * dt; crate.position.y -= c.v * dt; if (crate.position.y <= 0) { crate.position.y = 0; c.down = true; g.sound('fall', { at: crate.position.toArray(), gain: 1.4, echo: .3 }); g.puff(crate.position); g.shake(crate.position, .9); } }
        const d = Math.hypot(crate.position.x - g.me.p.x, crate.position.z - g.me.p.z);
        if (c.down && d < 1.05 && !g.me.dead) { s.crate = null; crate.visible = false; s.boost = true; g.took(); g.boosted(); g.banner('Fully fitted', 'Every part, and 160 health, until you die'); g.sound('earned', { gain: .8 }); }
        else if (c.t > byId.crate.secs) { s.crate = null; crate.visible = false; if (g.duel()) g.banner('Supply Drop', 'Nobody reached it'); else { const q = living().sort((a, b) => a.p.distanceTo(crate.position) - b.p.distanceTo(crate.position))[0]; if (q) { q.hp = q.max = 160; } g.banner('They took it', 'One of them now has 160 health'); } }
      }
      if (s.gull) {
        const b = s.gull; b.t += dt; b.cry -= dt; if (b.cry <= 0) { b.cry = R(1.1, 1.9); g.sound('gull', { at: b.p.toArray(), gain: .9, echo: .35 }); } if (!b.who || b.who.dead) b.who = living().sort((p, q) => p.p.distanceTo(b.p) - q.p.distanceTo(b.p))[0];
        if (b.who) { const q = b.who, flat = Math.hypot(q.p.x - b.p.x, q.p.z - b.p.z), dive = b.t > 1 && flat < 2.6, to = V(q.p.x, dive ? q.p.y + 1.5 : Math.min(g.hall().h - .75, 3), q.p.z).sub(b.p), L = to.length(); b.v.lerp(to.multiplyScalar((dive ? 9.5 : 5.5) / Math.max(.01, L)), 1 - Math.exp(-dt * (dive ? 9 : 3))); b.p.addScaledVector(b.v, dt);
          if (L < .42) { g.strike(q, b.v.clone().normalize(), 'gull'); g.sound('zap', { at: b.p.toArray(), gain: 1, echo: .2 }); g.sparks(b.p); s.gull = null; gull.visible = false; }
          else if (g.shootBack() && b.t > 1 && Math.random() < dt * .14) { g.sparks(b.p); g.sound('zap', { at: b.p.toArray(), gain: .8, echo: .2 }); s.gull = null; gull.visible = false; g.banner('Tin Gull', 'Shot down'); } }
        else { b.p.y += Math.sin(b.t * 3) * dt * .1; }
        if (b.t > 14) { s.gull = null; gull.visible = false; }
        const flap = Math.sin(b.t * 17) * (b.v.y < -2 ? .12 : .6); wl.rotation.z = -flap; wr.rotation.z = flap; gull.position.copy(b.p); gull.rotation.set(Math.atan2(b.v.y, Math.hypot(b.v.x, b.v.z)) * .8, Math.atan2(-b.v.x, -b.v.z), 0, 'YXZ');
      }
      if (s.tide) {
        const t = s.tide, H = g.hall(), was = t.t, u = sea.material.uniforms; t.t += dt; if (t.t < 0) { t.siren -= dt; if (t.siren <= 0) { t.siren = 2; g.sound('siren', { gain: .55, echo: .4 }); } } if (was < -.6 && t.t >= -.6) { g.sound('wave', { gain: 1, echo: .3 }); g.shake(null, .9); }
        const front = H.z0 - 1 + Math.max(0, t.t) / 2.1 * (H.z1 - H.z0 + 4), deep = .72 * Math.min(1, Math.max(0, t.t * 3)) * (1 - Math.min(1, Math.max(0, (t.t - 3.4) / 1.5))); u.uT.value = clock % 600; u.front.value = front; u.deep.value = deep; u.dim.value = .35 + .65 * (s.level ?? 1); t.deep = deep;
        if (!g.duel()) for (const q of g.people()) if (!q.dead && !t.hit.has(q) && t.t > 0 && front > q.p.z + .3 && q.p.y < .4 && deep > .3) { t.hit.add(q); g.strike(q, V(R(-.2, .2), 0, 1).normalize()); }
        if (!g.me.dead && t.t > 0 && front > g.me.p.z + .3 && deep > .4 && g.me.p.y < .3) { g.drown(t.theirs); }
        if (t.t > 5.1) { s.tide = null; sea.visible = false; }
      }
    },
  });
}
/** Simple pictures for the buttons, all 24 by 24. */
export const ICONS = {
  lights: '<circle cx="12" cy="12" r="3.500"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
  dark: '<path d="M9 17h6M10 20h4M12 4a5.500 5.500 0 0 0-3.300 9.900c.5.400.8 1 .8 1.600h5c0-.6.3-1.200.8-1.600A5.500 5.500 0 0 0 12 4zM4 4l16 16"/>',
  crate: '<path d="M4 9h16v11H4zM4 13h16M9 9v11M15 9v11M12 9V3M9 5.500L12 3l3 2.500"/>',
  gull: '<path d="M2 9c4-3 7-1 10 3 3-4 6-6 10-3M9.500 14c1 2 4 2 5 0M12 12v3"/>',
  tide: '<path d="M2 18c2.500 2 5 2 7 0s4.500-2 6.500 0 4.500 2 6.500 0M4 14c0-6 5-9 10-8-3 1-4 4-2 6 2 1.500 5 1 7-1"/>',
};
