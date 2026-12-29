// The title screen: your car flat out through the neon city at night with the police all over its back bumper. It is only for show, so nothing here
// goes through the rules in sim.js. The road carries on from place to place, and the camera cuts from one angle to the next.
import * as T from './vendor/three.js';
import { LONG, placeAt } from './road.js';
import { isNight } from './places.js';
// The first stretch where the city has its lights on.
const START = (() => { for (let n = 0; ; n++) if (placeAt(n * LONG + 9) === 'city' && isNight(n * LONG + 9)) return n * LONG + 60; })();
const PACE = 43, HOLD = 8.5, soft = k => k * k * (3 - 2 * k), BLUE = new T.Color('#2f6bff'), RED = new T.Color('#ff1f3a');
// Each angle: where the camera is and what it looks at, as [ahead of the car, across, up], sliding from the first to the second while it lasts. Then how wide it sees.
const TALL = [[[[7.6, 3.5, 1.5], [9.6, 2.2, 2.1]], [[-2, -0.2, 0.2], [-2, 0, 0.3]], 54], [[[5, -6.7, 1.2], [8.8, -5.2, 2.6]], [[0.4, -0.4, 0.1], [-1.4, 0, 0.2]], 60], [[[-23, 2.6, 5.4], [-19, -1.5, 4.4]], [[4, 0.4, -0.3], [6, 0, -0.3]], 50]];
const WIDE = [[[[7.2, 3.6, 1.3], [9, 2.4, 1.9]], [[-2, 0, 0.75], [-2, 0, 0.7]], 42], [[[5, -6.6, 1.1], [8, -5, 2.2]], [[0, 0, 0.8], [-1.6, 0, 0.8]], 46], [[[-21, 2.4, 4.6], [-18, -1.4, 3.8]], [[4, 0.4, 0.3], [6, 0, 0.3]], 40]];

export class Title {
  // `sim` is a drive with an empty road; `calm` is for people who asked their device for less movement.
  constructor(sim, calm) {
    this.sim = sim; this.calm = calm; this.t = 0; this.shot = 0; this.at = 0; sim.things = []; sim.next = 1e9; sim.s = START; sim.v = calm ? 24 : PACE; sim.gear = 5;
    this.cops = [[-7.6, 2.9, 0], [-9.4, -3.1, 1], [-15.5, 0.4, 2]].map(([gap, x, look], i) => { const q = sim.add('cop', START + gap, x, { look, v: PACE }); q.home = [gap, x, i]; return q; });
    sim.boss = { kind: 'chopper', h: 9.5, gap: -21, x: 1, lit: 0.5 }; this.go(0);
  }
  go(dt) {
    const S = this.sim, t = this.t += dt; S.s += S.v * dt; S.t += dt; S.road.reach(S.s + 480); S.road.drop(S.s - 90);
    // your car weaves; each of the three has a go at it in turn, and is shaken off
    const x = Math.sin(t * 0.62) * 1.5 + Math.sin(t * 1.27 + 1) * 0.7; S.vx = dt ? (x - S.x) / dt : 0; S.x = x;
    for (const q of this.cops) { const [gap, off, i] = q.home, lunge = Math.max(0, Math.sin(t * 0.8 + i * 2.1)) ** 4, was = q.x; q.s = S.s + gap + Math.sin(t * 0.9 + i * 2) * 1.1 + lunge * (i === 2 ? 3 : 2.1); q.x = off * (1 - lunge * 0.12) + x * 0.45 + Math.sin(t * 1.5 + i * 1.7) * 0.35; q.side = dt ? Math.max(-1, Math.min(1, (q.x - was) / dt / 3)) : 0; }
    const b = S.boss; b.x = x * 0.7 + Math.sin(t * 0.5) * 2.4; b.aim = x; b.h = 9.5 + Math.sin(t * 0.7); if ((this.at += dt) > HOLD) { this.at = 0; this.shot = (this.shot + 1) % 3; this.cut = true; }
  }
  // Back to the first angle, to see a car you have just picked.
  front() { this.shot = 0; this.at = 0; }
  view(tall) { const [pos, look, fov] = (tall ? TALL : WIDE)[this.shot], k = this.calm ? 0.5 : soft(Math.min(1, this.at / HOLD)), mix = ([a, b]) => a.map((v, i) => v + (b[i] - v) * k); return [mix(pos), mix(look), fov]; }
  // The police lights, on everything: a blue and a red wash in turn from behind, about once a second each. `sun` is the world's one big lamp, which is only moonlight at night.
  wash(world, M) {
    const p = this.t * 0.95 % 1, blue = p < 0.5, k = this.calm ? 0.5 : Math.sin(p * 2 % 1 * Math.PI) ** 0.7, S = this.sim; this.glow = (blue ? 1 : -1) * k; if (!world.night) return;
    world.sun.color.copy(blue ? BLUE : RED); world.sun.intensity = 0.7 + k * 4.2; world.place(S.road, S.s - 26, blue ? -13 : 13, 11, M); world.sun.position.setFromMatrixPosition(M); world.place(S.road, S.s + 1, 0, 0, M); world.sun.target.position.setFromMatrixPosition(M);
  }
}
