// Bluff Run characters: original low-poly animals built from Three.js primitives,
// with outfits, idle life and reactions (tap a bid, slam LIAR, down a hot-sauce shot).
import * as THREE from 'three';

export const SPECIES = {
  bear:    { name: 'Bear',      furs: ['#6b4a33', '#3b2a20', '#c9b8a0'], snout: 'muzzle', ears: 'round', light: '#d8b58f' },
  raccoon: { name: 'Raccoon',   furs: ['#7d7a78', '#5f5a57'], snout: 'short', ears: 'pointy', light: '#e9e4de', mask: '#23201f' },
  owl:     { name: 'Owl',       furs: ['#8a6a4a', '#b9b2a6', '#4e4a52'], snout: 'beak', ears: 'tufts', light: '#e8d6b4', bigEyes: true },
  cat:     { name: 'Cat',       furs: ['#e08a3a', '#2c2a2e', '#d9d4cc'], snout: 'short', ears: 'pointy', light: '#f3e6d6', whiskers: true },
  goat:    { name: 'Goat',      furs: ['#d9ccb2', '#7a6248'], snout: 'long', ears: 'side', light: '#efe6d4', horns: true, beard: true },
  badger:  { name: 'Badger',    furs: ['#3a3a3f'], snout: 'long', ears: 'round', light: '#f2f2f2', stripe: true },
  rabbit:  { name: 'Rabbit',    furs: ['#e8e2da', '#8a7360', '#555'], snout: 'short', ears: 'long', light: '#fff6ee' },
  croc:    { name: 'Crocodile', furs: ['#4f7a3a', '#3a5f45'], snout: 'croc', ears: 'none', light: '#c9d18f', eyesTop: true }
};
export const HATS = { none: 'No hat', bowler: 'Bowler', top: 'Top hat', cap: 'Cap', beanie: 'Beanie', cowboy: 'Cowboy hat', crown: 'Crown' };
export const EYES = { none: 'Nothing', specs: 'Round specs', shades: 'Shades', monocle: 'Monocle', patch: 'Eyepatch' };
export const NECK = { none: 'Nothing', bowtie: 'Bow tie', scarf: 'Scarf', chain: 'Gold chain', kerchief: 'Neckerchief' };
export const JACKETS = ['#2e3b55', '#5a1f24', '#2f4a33', '#3b2b4f', '#1d1d22', '#7a5a2a', '#c9c2b0', '#9a3b18'];

export const DEFAULT_AVATAR = { species: 'raccoon', fur: 0, hat: 'cap', eyes: 'none', neck: 'kerchief', jacket: 0 };

/** Fixed looks for the opponents and bosses. */
export const LOOKS = {
  Moss:    { species: 'bear', fur: 0, hat: 'beanie', eyes: 'none', neck: 'scarf', jacket: 2 },
  Vex:     { species: 'raccoon', fur: 1, hat: 'cap', eyes: 'shades', neck: 'chain', jacket: 4 },
  Abacus:  { species: 'owl', fur: 1, hat: 'none', eyes: 'specs', neck: 'bowtie', jacket: 0 },
  Parrot:  { species: 'cat', fur: 0, hat: 'bowler', eyes: 'none', neck: 'kerchief', jacket: 7 },
  Juniper: { species: 'goat', fur: 0, hat: 'cowboy', eyes: 'none', neck: 'kerchief', jacket: 5 },
  Bramble: { species: 'badger', fur: 0, hat: 'none', eyes: 'patch', neck: 'chain', jacket: 1 },
  Nettle:  { species: 'rabbit', fur: 1, hat: 'top', eyes: 'none', neck: 'bowtie', jacket: 3 },
  Tansy:   { species: 'croc', fur: 1, hat: 'cap', eyes: 'specs', neck: 'scarf', jacket: 6 },
  dealer:  { species: 'croc', fur: 0, hat: 'top', eyes: 'monocle', neck: 'bowtie', jacket: 4 },
  double:  { species: 'cat', fur: 1, hat: 'crown', eyes: 'none', neck: 'chain', jacket: 3 },
  shade:   { species: 'owl', fur: 2, hat: 'beanie', eyes: 'shades', neck: 'scarf', jacket: 4 }
};

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
const GOLD = () => mat('#d4a93c', { metalness: 0.85, roughness: 0.3 });
const sph = (r, m, seg = 16) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .75)), m);
const cyl = (rt, rb, h, m, seg = 16) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cone = (r, h, m, seg = 12) => new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

function buildHead(sp, look) {
  const fur = sp.furs[look.fur % sp.furs.length];
  const furM = mat(fur), lightM = mat(sp.light), dark = mat('#141010', { roughness: .4 });
  const head = new THREE.Group();
  const skull = sph(0.48, furM, 20); skull.scale.set(1, sp.snout === 'croc' ? .82 : .95, .95); head.add(skull);
  // Eyes (whites + pupils), kept as a group so they can blink.
  const eyes = new THREE.Group(); head.add(eyes);
  const er = sp.bigEyes ? 0.15 : 0.1, ey = sp.eyesTop ? 0.26 : 0.08, ex = sp.bigEyes ? 0.2 : 0.17;
  for (const s of [-1, 1]) {
    const w = at(sph(er, mat(sp.bigEyes ? '#f6c945' : '#fbf6ea', { roughness: .3 })), s * ex, ey, 0.38);
    const p = at(sph(er * .5, dark), s * ex, ey, 0.38 + er * .7);
    eyes.add(w, p);
  }
  head.userData.eyes = eyes;
  if (sp.mask) { const m = at(box(0.78, 0.18, 0.2, mat(sp.mask)), 0, 0.08, 0.3); head.add(m); }
  if (sp.stripe) { const st = at(box(0.14, 0.12, 0.8, lightM), 0, 0.42, 0); st.scale.set(1, 1, 1); head.add(st); }
  // Snout
  if (sp.snout === 'muzzle') { const m = at(sph(0.22, lightM), 0, -0.12, 0.38); m.scale.set(1.1, .8, 1); head.add(m, at(sph(0.08, dark), 0, -0.05, 0.58)); }
  else if (sp.snout === 'short') { head.add(at(sph(0.15, lightM), 0, -0.13, 0.4), at(sph(0.05, mat('#d77a8a')), 0, -0.07, 0.54)); }
  else if (sp.snout === 'long') { const c = cone(0.17, 0.42, lightM); c.rotation.x = Math.PI / 2; head.add(at(c, 0, -0.1, 0.55), at(sph(0.06, dark), 0, -0.1, 0.76)); }
  else if (sp.snout === 'beak') { const c = cone(0.09, 0.26, mat('#e0a23a')); c.rotation.x = Math.PI / 2 + .5; head.add(at(c, 0, -0.08, 0.5)); }
  else if (sp.snout === 'croc') {
    const top = at(box(0.42, 0.16, 0.7, furM), 0, -0.05, 0.58), jaw = at(box(0.38, 0.1, 0.62, lightM), 0, -0.18, 0.52);
    head.add(top, jaw);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const t = cone(0.025, 0.06, mat('#fff')); t.rotation.x = Math.PI; head.add(at(t, s * 0.18, -0.15, 0.35 + i * 0.11)); }
    head.add(at(sph(0.04, dark), -0.08, 0.04, 0.9), at(sph(0.04, dark), 0.08, 0.04, 0.9));
  }
  if (sp.whiskers) for (const s of [-1, 1]) for (const k of [-1, 1]) { const w = cyl(0.006, 0.006, 0.34, mat('#eee'), 4); w.rotation.z = Math.PI / 2 + k * .15 * s; head.add(at(w, s * 0.24, -0.1 + k * .03, 0.46)); }
  // Ears
  if (sp.ears === 'round') for (const s of [-1, 1]) { const e = at(sph(0.14, furM), s * 0.34, 0.38, 0); e.scale.set(1, 1, .5); head.add(e); }
  if (sp.ears === 'pointy') for (const s of [-1, 1]) { const e = at(cone(0.15, 0.3, furM, 4), s * 0.3, 0.48, 0); e.rotation.z = -s * .3; head.add(e); }
  if (sp.ears === 'long') for (const s of [-1, 1]) { const e = at(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.55, 4, 8), furM), s * 0.17, 0.82, -0.02); e.rotation.z = -s * .12; head.add(e); }
  if (sp.ears === 'side') for (const s of [-1, 1]) { const e = at(sph(0.16, furM), s * 0.5, 0.12, 0); e.scale.set(1.6, .5, .7); e.rotation.z = s * .4; head.add(e); }
  if (sp.ears === 'tufts') for (const s of [-1, 1]) { const e = at(cone(0.08, 0.24, furM, 5), s * 0.28, 0.5, 0); e.rotation.z = -s * .5; head.add(e); }
  if (sp.horns) for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12, Math.PI * 1.1), mat('#bfae8a')); at(h, s * 0.24, 0.42, -0.08); h.rotation.set(0, s * Math.PI / 2, 0); head.add(h); }
  if (sp.beard) { const b = cone(0.1, 0.26, lightM, 6); b.rotation.x = Math.PI; head.add(at(b, 0, -0.42, 0.34)); }
  // Hats
  const hatY = sp.ears === 'long' ? 0.42 : 0.4;
  const hat = new THREE.Group(); at(hat, 0, hatY, 0); head.add(hat);
  const hm = c => mat(c, { roughness: .6 });
  if (look.hat === 'bowler') { const c = at(sph(0.32, hm('#1b1714')), 0, 0.06, 0); c.scale.y = .75; hat.add(c, at(cyl(0.48, 0.48, 0.04, hm('#1b1714'), 20), 0, 0, 0), at(cyl(0.325, 0.325, 0.06, hm('#5a1f24'), 20), 0, 0.06, 0)); }
  if (look.hat === 'top') hat.add(at(cyl(0.29, 0.31, 0.62, hm('#151216'), 20), 0, 0.33, 0), at(cyl(0.5, 0.5, 0.04, hm('#151216'), 20), 0, 0.02, 0), at(cyl(0.315, 0.315, 0.09, hm('#7a1f2a'), 20), 0, 0.1, 0));
  if (look.hat === 'cap') { const c = at(sph(0.42, hm('#c8322f')), 0, -0.04, 0); c.scale.y = .6; const v = at(box(0.42, 0.04, 0.34, hm('#c8322f')), 0, -0.07, 0.42); hat.add(c, v); }
  if (look.hat === 'beanie') { const c = at(sph(0.46, hm(look === LOOKS.shade ? '#18161b' : '#2f6b8a')), 0, -0.05, 0); c.scale.y = .72; hat.add(c, at(new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.06, 8, 20), hm('#e9dcc0')), 0, -0.12, 0)); hat.children.at(-1).rotation.x = Math.PI / 2; if (look !== LOOKS.shade) hat.add(at(sph(0.1, hm('#e9dcc0')), 0, 0.3, 0)); }
  if (look.hat === 'cowboy') { const b = at(cyl(0.62, 0.62, 0.04, hm('#7a5233'), 24), 0, 0, 0); const c = at(cyl(0.26, 0.32, 0.34, hm('#7a5233'), 16), 0, 0.18, 0); hat.add(b, c, at(cyl(0.325, 0.325, 0.06, hm('#3a2416'), 16), 0, 0.06, 0)); }
  if (look.hat === 'crown') { const g = GOLD(); hat.add(at(cyl(0.3, 0.3, 0.2, g, 16), 0, 0.06, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; hat.add(at(cone(0.06, 0.16, g, 4), Math.sin(a) * 0.27, 0.22, Math.cos(a) * 0.27)); } hat.add(at(sph(0.05, mat('#c8322f', { roughness: .2 })), 0, 0.08, 0.3)); }
  // Eyewear
  const ez = 0.38 + er * 0.9;
  if (look.eyes === 'specs') for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(er * 1.25, 0.018, 6, 16), mat('#b08a3a', { metalness: .7, roughness: .3 })); head.add(at(r, s * ex, ey, ez)); }
  if (look.eyes === 'shades') { const m = mat('#0b0b0d', { roughness: .15, metalness: .4 }); for (const s of [-1, 1]) head.add(at(box(er * 2.6, er * 1.6, 0.04, m), s * ex, ey, ez)); head.add(at(box(0.5, 0.03, 0.03, m), 0, ey + er * .5, ez)); }
  if (look.eyes === 'monocle') { head.add(at(new THREE.Mesh(new THREE.TorusGeometry(er * 1.35, 0.02, 6, 16), GOLD()), ex, ey, ez)); const ch = cyl(0.008, 0.008, 0.4, GOLD(), 4); ch.rotation.z = .3; head.add(at(ch, ex + 0.08, ey - 0.25, ez - 0.02)); }
  if (look.eyes === 'patch') { head.add(at(cyl(er * 1.3, er * 1.3, 0.03, dark, 12), -ex, ey, ez - 0.01)); head.children.at(-1).rotation.x = Math.PI / 2; const s = box(0.9, 0.025, 0.02, dark); s.rotation.z = -.5; head.add(at(s, 0, ey + 0.12, 0.33)); }
  head.userData.fur = furM;
  return head;
}

/** A seated character. Faces +z. Table top is at y = 0 in front of it. */
export class Character {
  constructor(look = DEFAULT_AVATAR, { scale = 1.35 } = {}) {
    this.look = look;
    const sp = SPECIES[look.species] || SPECIES.bear;
    const g = this.group = new THREE.Group();
    g.scale.setScalar(scale);
    const jacket = mat(JACKETS[look.jacket % JACKETS.length], { roughness: .85 });
    const shirt = mat('#e9dcc0');
    const body = this.body = new THREE.Group(); g.add(body);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.6, 6, 16), jacket); torso.scale.set(1, 1, .72); at(torso, 0, 0.35, 0);
    torso.castShadow = true;
    const chest = at(box(0.36, 0.5, 0.08, shirt), 0, 0.55, 0.33);
    body.add(torso, chest);
    // Neckwear
    if (look.neck === 'bowtie') for (const s of [-1, 1]) { const c = cone(0.09, 0.16, mat('#8a1c22'), 4); c.rotation.z = s * Math.PI / 2; body.add(at(c, s * 0.08, 0.85, 0.37)); }
    if (look.neck === 'scarf') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 20), mat('#b8452f')); t.rotation.x = Math.PI / 2; body.add(at(t, 0, 0.95, 0.02)); }
    if (look.neck === 'chain') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 24), GOLD()); t.rotation.x = Math.PI / 2 - .5; body.add(at(t, 0, 0.82, 0.12)); }
    if (look.neck === 'kerchief') { const c = cone(0.18, 0.26, mat('#c8322f'), 3); c.rotation.x = Math.PI; body.add(at(c, 0, 0.8, 0.36)); }
    const head = this.head = buildHead(sp, look); at(head, 0, 1.45, 0.05);
    head.traverse(o => { if (o.isMesh) o.castShadow = true; });
    body.add(head);
    // Arms: a group at each shoulder pointing at a target; hands rest on the table.
    const furM = head.userData.fur;
    this.arms = [-1, 1].map(s => {
      const arm = new THREE.Group(); at(arm, s * 0.56, 0.82, 0.02);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.85, 4, 10), jacket);
      sleeve.rotation.x = Math.PI / 2; at(sleeve, 0, 0, 0.5); sleeve.castShadow = true;
      const hand = at(sph(0.15, furM), 0, 0, 1.02); hand.castShadow = true;
      arm.add(sleeve, hand);
      body.add(arm);
      arm.userData.hand = hand;
      return arm;
    });
    this.rest = [this.aim(this.arms[0], new THREE.Vector3(-0.42, -0.02, 1.0)), this.aim(this.arms[1], new THREE.Vector3(0.42, -0.02, 1.0))];
    this.arms.forEach((a, i) => a.quaternion.copy(this.rest[i]));
    // Hot-sauce shot glass by the right hand.
    const glass = this.glass = new THREE.Group();
    glass.add(cyl(0.09, 0.075, 0.18, new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .35, roughness: .05 }), 12));
    glass.add(at(cyl(0.075, 0.068, 0.12, mat('#d2281e', { emissive: '#5a0800', roughness: .3 }), 12), 0, -0.02, 0));
    at(glass, 0.85, 0.09, 1.05); g.add(glass);
    this.glassHome = glass.position.clone();
    // Steam puffs for the hot sauce.
    this.puffs = Array.from({ length: 6 }, () => { const p = sph(0.07, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 }), 8); head.add(p); return p; });
    this.t = Math.random() * 10; this.blinkAt = 2 + Math.random() * 3; this.busy = null;
    this.flush = 0;
    this.thinking = false;
  }

  /** Quaternion that points an arm group's +z at a target in body space. */
  aim(arm, target) {
    const from = new THREE.Vector3(0, 0, 1), to = target.clone().sub(arm.position).normalize();
    return new THREE.Quaternion().setFromUnitVectors(from, to);
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    if (!this.busy) {
      this.body.position.y = Math.sin(t * 1.6) * 0.015;
      this.head.rotation.y = Math.sin(t * 0.5) * 0.12 + (this.thinking ? Math.sin(t * 2.2) * 0.08 : 0);
      this.head.rotation.z = this.thinking ? 0.18 : Math.sin(t * 0.7) * 0.03;
      this.body.rotation.x = this.thinking ? 0.12 : 0;
    }
    // Blink
    const eyes = this.head.userData.eyes;
    if (t > this.blinkAt) { eyes.scale.y = 0.1; if (t > this.blinkAt + 0.12) { eyes.scale.y = 1; this.blinkAt = t + 2 + Math.random() * 4; } }
    // Face flushes red after hot sauce, then fades.
    if (this.flush > 0) {
      this.flush = Math.max(0, this.flush - dt * 0.35);
      this.head.userData.fur.emissive.setRGB(this.flush * 0.8, 0, 0);
      this.puffs.forEach((p, i) => {
        const k = (t * 0.8 + i / 6) % 1;
        p.position.set(Math.sin(i * 2.1) * 0.35, 0.3 + k * 0.9, -0.1 + Math.cos(i) * 0.2);
        p.scale.setScalar(0.6 + k * 1.4);
        p.material.opacity = this.flush * (1 - k) * 0.7;
      });
    }
  }

  /** Small tween helper driven by the scene's tweens. */
  async anim(scene, ms, fn) { await scene.tween(ms, fn); }

  async tapBid(scene) {
    if (this.busy) return; this.busy = 'tap';
    const a = this.arms[1], q0 = this.rest[1], up = this.aim(a, new THREE.Vector3(0.3, 0.5, 0.95));
    await scene.tween(160, t => a.quaternion.slerpQuaternions(q0, up, t));
    await scene.tween(120, t => a.quaternion.slerpQuaternions(up, q0, t * t));
    this.head.rotation.x = 0.15; await scene.tween(160, t => { this.head.rotation.x = 0.15 * (1 - t); });
    this.busy = null;
  }

  async slam(scene) {
    this.busy = 'slam';
    const up = this.arms.map((a, i) => this.aim(a, new THREE.Vector3(i ? 0.5 : -0.5, 0.9, 0.8)));
    await scene.tween(220, t => { this.arms.forEach((a, i) => a.quaternion.slerpQuaternions(this.rest[i], up[i], t)); this.body.position.y = t * 0.15; this.body.rotation.x = t * 0.25; });
    await scene.tween(110, t => { this.arms.forEach((a, i) => a.quaternion.slerpQuaternions(up[i], this.rest[i], t)); this.body.position.y = 0.15 * (1 - t); });
    scene.shake(0.35);
    await scene.tween(420, t => { this.head.rotation.y = Math.sin(t * Math.PI * 4) * 0.35 * (1 - t); });
    this.body.rotation.x = 0;
    this.busy = null;
  }

  async drink(scene) {
    this.busy = 'drink';
    const a = this.arms[1], q0 = this.rest[1];
    const mouth = new THREE.Vector3(0.12, 1.25, 0.55);
    const qUp = this.aim(a, mouth);
    const hand = a.userData.hand;
    // Pick up the glass, drink, put it back.
    const g = this.glass, home = this.glassHome.clone();
    await scene.tween(260, t => { a.quaternion.slerpQuaternions(q0, this.aim(a, new THREE.Vector3(0.6, 0.05, 1.0)), t); });
    await scene.tween(420, t => {
      a.quaternion.slerpQuaternions(this.aim(a, new THREE.Vector3(0.6, 0.05, 1.0)), qUp, t);
      const hp = new THREE.Vector3(); hand.getWorldPosition(hp); this.group.worldToLocal(hp);
      g.position.lerpVectors(home, hp.add(new THREE.Vector3(0, 0.1, 0.05)), Math.min(1, t * 1.3));
      this.head.rotation.x = -0.45 * t;
    });
    await scene.tween(260, () => {});
    this.flush = 1;
    await scene.tween(300, t => { a.quaternion.slerpQuaternions(qUp, q0, t); g.position.lerpVectors(g.position.clone(), home, t); this.head.rotation.x = -0.45 * (1 - t); });
    g.position.copy(home);
    await scene.tween(500, t => { this.body.position.x = Math.sin(t * 60) * 0.03 * (1 - t); });
    this.body.position.x = 0;
    this.busy = null;
  }

  async cheer(scene) {
    this.busy = 'cheer';
    const up = this.arms.map((a, i) => this.aim(a, new THREE.Vector3(i ? 0.7 : -0.7, 2.0, 0.3)));
    await scene.tween(260, t => this.arms.forEach((a, i) => a.quaternion.slerpQuaternions(this.rest[i], up[i], t)));
    await scene.tween(500, t => { this.body.position.y = Math.abs(Math.sin(t * Math.PI * 2)) * 0.12; });
    await scene.tween(260, t => this.arms.forEach((a, i) => a.quaternion.slerpQuaternions(up[i], this.rest[i], t)));
    this.busy = null;
  }

  async slump(scene) {
    this.busy = 'slump';
    await scene.tween(500, t => { this.body.rotation.x = 0.35 * t; this.head.rotation.x = 0.4 * t; });
    this.busy = 'out';
  }
}

/* ------------------------------------------------------------------ portraits */

let pr = null;
const portraitCache = new Map();
/** Render a head-and-shoulders portrait of a look to a data URL. */
export function portrait(look, size = 160) {
  const key = JSON.stringify(look) + size;
  if (portraitCache.has(key)) return portraitCache.get(key);
  if (!pr) {
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#fff1dc', '#2a1a20', 1.6));
    const key = new THREE.DirectionalLight('#ffd9a0', 2.2); key.position.set(2, 3, 4); scene.add(key);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    pr = { renderer, scene, cam };
  }
  pr.renderer.setPixelRatio(1); pr.renderer.setSize(size, size, false);
  const c = new Character(look, { scale: 1 });
  pr.scene.add(c.group);
  const tall = look.hat === 'top' || look.species === 'rabbit';
  pr.cam.position.set(0.9, 1.75 + (tall ? .2 : 0), 3.4); pr.cam.lookAt(0, 1.45 + (tall ? .2 : 0), 0);
  pr.renderer.render(pr.scene, pr.cam);
  const url = pr.renderer.domElement.toDataURL();
  pr.scene.remove(c.group);
  c.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); } });
  portraitCache.set(key, url);
  return url;
}

/** A small live, turning preview of a look in its own canvas. Returns { set(look), stop() }. */
export function livePreview(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff1dc', '#2a1a20', 1.4));
  const key = new THREE.SpotLight('#ffd9a0', 40, 20, 0.6, 0.5); key.position.set(1.5, 5, 4); scene.add(key);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  cam.position.set(0, 1.5, 4.6); cam.lookAt(0, 1.05, 0);
  const stand = cyl(0.9, 0.9, 0.08, mat('#3a2416'), 32); stand.position.y = -0.62; scene.add(stand);
  let ch = null, alive = true, last = performance.now();
  const fakeScene = { tween: (ms, fn) => new Promise(res => { const t0 = performance.now(); const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); fn(t); t < 1 ? requestAnimationFrame(step) : res(); }; step(); }), shake() {} };
  const set = look => { if (ch) scene.remove(ch.group); ch = new Character(look, { scale: 1 }); ch.group.position.y = -0.55; ch.glass.visible = false; scene.add(ch.group); };
  const loop = () => {
    if (!alive) return; requestAnimationFrame(loop);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const now = performance.now(), dt = (now - last) / 1000; last = now;
    if (ch) { ch.update(dt); ch.group.rotation.y = Math.sin(now / 1400) * 0.5; }
    renderer.render(scene, cam);
  };
  loop();
  return { set, cheer: () => ch?.cheer(fakeScene), stop: () => { alive = false; renderer.dispose(); } };
}
