// Low-poly animated units: drones, survivors, rooftop towers, and combat effects.
import * as THREE from 'three';
import type { DroneKind, TowerKind, FireMode } from './game';
import { radialTex } from './town';

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...extra });
const glow = (color: string) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3), toneMapped: false });

// shared materials
const M = {
  body: std('#2a2e35', { metalness: 0.4 }), white: std('#e6e8ea', { metalness: 0.2 }), arm: std('#1d2026'),
  rotor: new THREE.MeshBasicMaterial({ color: '#c9d1d9', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
  red: glow('#ff2a3c'), amber: glow('#ffb020'), pink: glow('#ff4fd8'), cyan: glow('#4fe9ff'), teal: glow('#3fe0c5'), orange2: glow('#ff7a1a'), violet: glow('#b06bff'),
  modeFree: glow('#47ff8a'), modeReturn: glow('#ffc23d'), modeHold: glow('#ff3b4a'),
  jacket: std('#2f9e8a'), jacket2: std('#3d6fb0'), jacket3: std('#c8553d'), legs: std('#2c2f38'), skin: std('#d9a47e'), pack: std('#6b5a3c'),
  metal: std('#59616b', { metalness: 0.6, roughness: 0.4 }), dark: std('#30353c', { metalness: 0.5 }), tealM: std('#2fb79c'),
  purple: std('#7d5fd1'), orange: std('#d9822b'),
};
const shadowTex = radialTex('rgba(0,0,0,0.9)');

export interface DroneView { g: THREE.Group; rotors: THREE.Object3D[]; shadow: THREE.Mesh; bar?: { bg: THREE.Sprite; fg: THREE.Sprite } }

export function makeDrone(kind: DroneKind): DroneView {
  const g = new THREE.Group(), rotors: THREE.Object3D[] = [];
  const s = ({ scout: 0.8, striker: 1, hauler: 1.9, swarm: 0.5, hunter: 1.1, jammer: 1.3, mother: 5, spotter: 0.85 } as Record<DroneKind, number>)[kind];
  const led = kind === 'scout' || kind === 'spotter' ? M.amber : kind === 'swarm' ? M.pink : kind === 'hunter' ? M.orange2 : kind === 'jammer' ? M.violet : M.red;
  const bodyMat = kind === 'spotter' ? M.white : M.body;
  if (kind === 'mother') {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 3, 6), bodyMat);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), M.dark);
    dome.position.y = 1.5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.35, 6, 24), M.red);
    ring.rotation.x = Math.PI / 2;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), M.red);
    eye.position.y = -1.8;
    g.add(hull, dome, ring, eye);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(5, 0.6, 1), M.arm);
      arm.position.set(Math.cos(a) * 9, 0.6, Math.sin(a) * 9); arm.rotation.y = -a;
      const rot = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.1, 16), M.rotor);
      rot.position.set(Math.cos(a) * 11.5, 1.2, Math.sin(a) * 11.5);
      g.add(arm, rot); rotors.push(rot);
    }
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6 * s, 0.55 * s, 1.1 * s), bodyMat);
    g.add(body);
    if (kind === 'hunter') {
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.1 * s, 1.4 * s, 6), M.dark);
      gun.rotation.x = Math.PI / 2; gun.position.set(0, -0.35 * s, 0.6 * s); g.add(gun);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 8, 6), M.orange2); lens.position.set(0, -0.3 * s, 0.25 * s); g.add(lens);
    }
    if (kind === 'jammer') {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2 * s, 5), M.metal); ant.position.y = 1.1 * s; g.add(ant);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9 * s, 0.07, 6, 20), M.violet); ring.rotation.x = Math.PI / 2; ring.position.y = 1.6 * s; g.add(ring); rotors.push(ring);
    }
    if (kind === 'hauler') {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(1.2 * s, 0.9 * s, 0.9 * s), M.metal);
      pod.position.y = -0.7 * s; g.add(pod);
    }
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5 * s, 0.14 * s, 0.18 * s), M.arm);
      arm.position.set(Math.cos(a) * 0.9 * s, 0.1 * s, Math.sin(a) * 0.9 * s); arm.rotation.y = -a;
      const rot = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * s, 0.75 * s, 0.03, 12), M.rotor);
      rot.position.set(Math.cos(a) * 1.6 * s, 0.3 * s, Math.sin(a) * 1.6 * s);
      g.add(arm, rot); rotors.push(rot);
    }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s + 0.12, 8, 6), led);
    eye.position.set(0, 0, 0.6 * s); g.add(eye);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s + 0.06, 6, 4), led);
    tail.position.set(0, 0.1, -0.6 * s); g.add(tail);
  }
  // LED halo for readability and bloom
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(kind === 'scout' || kind === 'spotter' ? '#ffb020' : kind === 'swarm' ? '#ff4fd8' : kind === 'hunter' ? '#ff7a1a' : kind === 'jammer' ? '#b06bff' : '#ff2a3c'),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  halo.scale.setScalar(kind === 'mother' ? 40 : 6 * s + 2);
  g.add(halo);
  g.scale.setScalar(kind === 'mother' ? 1 : 1.6); // drones read larger than life
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(kind === 'mother' ? 14 : 3 * s, 16), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.45, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  let bar: DroneView['bar'];
  if (kind === 'hauler' || kind === 'mother' || kind === 'jammer') {
    const mk = (c: string) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, depthTest: false })); sp.center.set(0, 0.5); sp.renderOrder = 10; return sp; };
    bar = { bg: mk('#1b1e24'), fg: mk('#ff4d5e') };
  }
  return { g, rotors, shadow, bar };
}

export interface PersonView { g: THREE.Group; legL: THREE.Object3D; legR: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D }
export function makePerson(i: number): PersonView {
  const g = new THREE.Group();
  const jacket = [M.jacket, M.jacket2, M.jacket3][i % 3];
  const leg = () => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), M.legs); m.position.y = -0.42; p.add(m); p.position.y = 0.9; return p; };
  const legL = leg(), legR = leg();
  legL.position.x = -0.15; legR.position.x = 0.15;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.34), jacket); torso.position.y = 1.28;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), M.skin); head.position.y = 1.86;
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.22), M.pack); pack.position.set(0, 1.32, -0.26);
  const arm = (x: number) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.66, 0.18), jacket); m.position.y = -0.3; p.add(m); p.position.set(x, 1.6, 0); return p; };
  const armL = arm(-0.38), armR = arm(0.38);
  g.add(legL, legR, torso, head, pack, armL, armR);
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  g.scale.setScalar(2.2); // a touch larger than life so squads read on a phone
  return { g, legL, legR, armL, armR };
}

export interface TowerView { g: THREE.Group; head: THREE.Object3D; spin?: THREE.Object3D; lamp: THREE.Mesh }
export function modeMat(m: FireMode) { return m === 'free' ? M.modeFree : m === 'return' ? M.modeReturn : M.modeHold; }
export function makeTower(kind: TowerKind, level: number, hq: boolean): TowerView {
  const g = new THREE.Group();
  const k = 1 + (level - 1) * 0.18;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6 * k, 2 * k, 0.6, 8), M.dark);
  base.position.y = 0.3; g.add(base);
  const head = new THREE.Group(); head.position.y = 1.6 * k; g.add(head);
  let spin: THREE.Object3D | undefined;
  if (kind === 'netter') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.4, 6), M.metal); post.position.y = 1; g.add(post);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.4 * k, 1 * k, 1.8 * k), M.tealM); head.add(box);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * k, 0.22 * k, 2.6 * k, 6), M.dark);
    barrel.rotation.x = Math.PI / 2 - 0.35; barrel.position.set(0, 0.45 * k, 1.5 * k); head.add(barrel);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * k, 0.5 * k, 0.6 * k, 8), M.metal);
    drum.rotation.z = Math.PI / 2; drum.position.set(0.95 * k, 0.1, 0); head.add(drum);
  } else if (kind === 'flak') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(2 * k, 1.2 * k, 2 * k), M.orange); head.add(box);
    for (const x of [-0.45, 0.45]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * k, 0.26 * k, 3.2 * k, 6), M.dark);
      barrel.rotation.x = Math.PI / 2 - 0.7; barrel.position.set(x * k, 1 * k, 1.2 * k); head.add(barrel);
    }
  } else {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 6 * k, 6), M.metal); mast.position.y = 3 * k; g.add(mast);
    for (let i = 0; i < 3; i++) {
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.8 * k, 0.5, 10, 1, true), M.purple);
      const a = (i / 3) * Math.PI * 2;
      dish.position.set(Math.cos(a) * 0.6, 2 * k + i * 1.4 * k, Math.sin(a) * 0.6); dish.rotation.z = Math.PI / 2; dish.rotation.y = -a;
      g.add(dish);
    }
    spin = new THREE.Mesh(new THREE.TorusGeometry(1.4 * k, 0.12, 6, 24), glow('#b08cff'));
    spin.position.y = 6.2 * k; spin.rotation.x = Math.PI / 2; g.add(spin);
  }
  for (let i = 1; i < level; i++) { // level stripes
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75 * k, 0.1, 4, 20), M.teal);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.6 + i * 0.25; g.add(ring);
  }
  if (hq) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 5), M.metal); pole.position.set(-2.4, 4.5, 0);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.8), new THREE.MeshStandardMaterial({ color: '#3fe0c5', side: THREE.DoubleSide, emissive: '#0d4a40' }));
    flag.position.set(-0.9, 8, 0);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), M.teal); beacon.position.set(-2.4, 9.2, 0);
    g.add(pole, flag, beacon);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), M.modeFree);
  lamp.position.set(0, 1.1 * k, -0.7 * k); head.add(lamp);
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  g.scale.setScalar(2.1);
  return { g, head, spin, lamp };
}

/** A lattice phone mast or a substation, owned by HALO. */
export function makeSite(kind: 'mast' | 'substation', core: boolean): { g: THREE.Group; light: THREE.Mesh; ring?: THREE.Mesh } {
  const g = new THREE.Group();
  let light: THREE.Mesh, ring: THREE.Mesh | undefined;
  if (kind === 'mast') {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.8, 34, 4, 6, true), new THREE.MeshStandardMaterial({ color: '#9aa1a8', wireframe: true }));
    tower.position.y = 17; tower.rotation.y = Math.PI / 4;
    const core2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, 34, 4), M.metal); core2.position.y = 17;
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 0.9), M.white);
      const a = (i / 3) * Math.PI * 2; p.position.set(Math.cos(a) * 0.9, 31, Math.sin(a) * 0.9); p.rotation.y = -a; g.add(p);
    }
    light = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), M.red); light.position.y = 34.6;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 2), M.white); cabin.position.set(3, 1.2, 0);
    g.add(tower, core2, light, cabin);
  } else {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(34, 0.4, 24), std('#9a958c')); slab.position.y = 0.2; g.add(slab);
    for (let i = 0; i < 4; i++) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4, 3.5), M.metal); t.position.set(-11 + i * 7.3, 2.4, -4); g.add(t);
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 3, 6), std('#a7c3d0')); ins.position.set(-11 + i * 7.3, 5.8, -4); g.add(ins);
    }
    for (const z of [-10, 10]) for (const x of [-15, 15]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9, 0.4), M.metal); post.position.set(x * 0.8, 4.5, z * 0.4); g.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 0.5), M.metal); beam.position.set(0, 9, 0); g.add(beam);
    const fence = new THREE.Mesh(new THREE.BoxGeometry(34, 2.2, 24), new THREE.MeshStandardMaterial({ color: '#7d858c', wireframe: true }));
    fence.position.y = 1.3; g.add(fence);
    light = new THREE.Mesh(new THREE.SphereGeometry(core ? 2.2 : 1, 12, 8), M.red); light.position.set(0, 4, 6); g.add(light);
    if (core) {
      ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.45, 8, 40), M.red);
      ring.rotation.x = Math.PI / 2; ring.position.y = 16; g.add(ring);
    }
  }
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return { g, light, ring };
}

// ---------- effects ----------
export class Effects {
  group = new THREE.Group();
  private shots: { l: THREE.Line; t: number }[] = [];
  private booms: { m: THREE.Mesh; f: THREE.Sprite; t: number; size: number }[] = [];
  private shotMat = { netter: new THREE.LineBasicMaterial({ color: new THREE.Color('#fff2b0').multiplyScalar(3), transparent: true, toneMapped: false }),
    flak: new THREE.LineBasicMaterial({ color: new THREE.Color('#ffa64d').multiplyScalar(3), transparent: true, toneMapped: false }),
    jammer: new THREE.LineBasicMaterial({ color: '#b08cff', transparent: true }),
    squad: new THREE.LineBasicMaterial({ color: new THREE.Color('#bff7ff').multiplyScalar(2), transparent: true, toneMapped: false }),
    hunter: new THREE.LineBasicMaterial({ color: new THREE.Color('#ff7a1a').multiplyScalar(3), transparent: true, toneMapped: false }) };
  private boomGeo = new THREE.IcosahedronGeometry(1, 1);
  private flashTex = radialTex('#ffd9a0');

  shot(a: [number, number, number], b: [number, number, number], kind: TowerKind | 'squad' | 'hunter') {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0], a[1], -a[2]), new THREE.Vector3(b[0], b[1], -b[2])]);
    const l = new THREE.Line(g, this.shotMat[kind].clone());
    this.group.add(l); this.shots.push({ l, t: 0.1 });
  }
  boom(a: [number, number, number], size: number) {
    const m = new THREE.Mesh(this.boomGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3d').multiplyScalar(2.5), transparent: true, toneMapped: false, depthWrite: false }));
    m.position.set(a[0], a[1], -a[2]);
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flashTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    f.position.copy(m.position); f.scale.setScalar(size * 4);
    this.group.add(m, f); this.booms.push({ m, f, t: 0, size });
  }
  update(dt: number) {
    for (const s of this.shots) { s.t -= dt; (s.l.material as THREE.LineBasicMaterial).opacity = Math.max(0, s.t / 0.1); }
    for (const s of this.shots.filter(s => s.t <= 0)) { this.group.remove(s.l); s.l.geometry.dispose(); (s.l.material as THREE.Material).dispose(); }
    this.shots = this.shots.filter(s => s.t > 0);
    for (const b of this.booms) {
      b.t += dt;
      const k = b.t / 0.45;
      b.m.scale.setScalar(b.size * (0.4 + k * 1.2));
      (b.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - k);
      (b.f.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - k * 1.6);
    }
    for (const b of this.booms.filter(b => b.t > 0.45)) { this.group.remove(b.m, b.f); (b.m.material as THREE.Material).dispose(); (b.f.material as THREE.Material).dispose(); }
    this.booms = this.booms.filter(b => b.t <= 0.45);
  }
}
