// Your best drive, driven again as a see-through car. It is only a trace: where the car was, twice a second. The road is new every time, so the ghost
// drives through things, and nothing can touch it.
import * as T from './vendor/three.js';
const STEP = 0.5, MOST = 2400, KEY = 'gumball-ghost-', clamp = (v, a, b) => Math.max(a, Math.min(b, v));       // twenty minutes at most
export const load = mode => { try { const g = JSON.parse(localStorage.getItem(KEY + mode)); return g && Array.isArray(g.s) && Array.isArray(g.x) && g.s.length === g.x.length && g.s.length > 4 && g.s.every(Number.isFinite) && g.x.every(Number.isFinite) ? g : null; } catch { return null; } };
export class Trace {
  constructor() { this.s = []; this.x = []; }
  add(S) { while (this.s.length < MOST && S.t >= this.s.length * STEP) { this.s.push(Math.round(S.s * 10)); this.x.push(Math.round(S.x * 10)); } }
  // Kept in tenths of a metre, each as the step from the one before.
  save(mode, car, far) { const d = l => l.map((v, i) => (i ? v - l[i - 1] : v)); try { localStorage.setItem(KEY + mode, JSON.stringify({ car, far, s: d(this.s), x: d(this.x) })); } catch { /* no room, or a private window */ } }
}
const undo = l => { let v = 0; return l.map(d => (v += d) / 10); };
const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, tint: { value: new T.Color('#6ff0ff') } },
  vertexShader: 'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform float k;uniform vec3 tint;varying vec3 n,e;void main(){float r=1.-abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(mix(tint,vec3(1.),r*r*.7),(.2+.7*r*r)*k);\n#include <colorspace_fragment>\n}' });
export class Ghost {
  constructor(g, make) { this.s = undo(g.s); this.x = undo(g.x); this.far = g.far || 0; this.end = (this.s.length - 1) * STEP; this.group = new T.Group(); this.group.matrixAutoUpdate = false; this.hull = new T.Group(); this.hull.scale.setScalar(1.18); this.group.add(this.hull); this.car = make(g.car, mat); this.car.position.y = 0.74; this.hull.add(this.car); this.group.visible = false; this.m = new T.Matrix4(); this.v = new T.Vector3(); this.ahead = 0; }
  at(t, l) { const q = clamp(t / STEP, 0, l.length - 1), i = Math.min(l.length - 2, Math.floor(q)), u = q - i; return l[i] + (l[i + 1] - l[i]) * u; }
  // Returns 1 when you overtake it, -1 when it overtakes you, and 0 otherwise. Moves the little name tag along with it.
  update(S, dt, world, camera, w, h, tag) {
    const over = S.t > this.end, s = this.at(S.t, this.s), x = this.at(S.t, this.x), ds = s - S.s, k = over ? 0 : Math.min(1, Math.max(0, (Math.abs(ds) - 5) / 9 + Math.max(0, Math.abs(x - S.x) - 1.6) / 3)); this.group.visible = k > 0.02 && ds > -16 && ds < Math.min(260, world.reach - 25); mat.uniforms.k.value = k; let passed = 0;
    if (this.group.visible) { world.place(S.road, s, x, 0, this.group.matrix, -(this.at(S.t + 0.15, this.x) - x) * 0.25); this.group.matrixWorldNeedsUpdate = true; this.car.turn((this.at(S.t + 0.1, this.s) - s) * 10 * dt / 1.18, [0.18, 0.18]); }
    if (!over && S.t > 6 && Math.abs(ds) > 6) { const side = Math.sign(-ds); if (this.ahead && side !== this.ahead) passed = side; this.ahead = side; }
    let seen = this.group.visible && ds > 12; if (seen) { world.place(S.road, s, x, 3.1, this.m); this.v.setFromMatrixPosition(this.m).project(camera); seen = this.v.z < 1 && Math.abs(this.v.x) < 1; if (seen) { tag.style.transform = `translate(${((this.v.x + 1) / 2 * w).toFixed(1)}px,${((1 - this.v.y) / 2 * h).toFixed(1)}px)`; const text = `${Math.round(ds)} m`; if (text !== this.text) tag.lastChild.textContent = this.text = text; } } if (tag.hidden === seen) tag.hidden = !seen; return passed;
  }
  free() { this.group.removeFromParent(); this.car.free(); }
}
