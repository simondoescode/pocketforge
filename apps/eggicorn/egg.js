// An egg that hints at who is inside. Taps crack it: the light in the cracks is her mane's colour.
import { Color, Group, Mesh, SphereGeometry, Vector3 } from './vendor/three.js';
import { vinyl } from './light.js';
import { eggShape } from './room.js';
const PARS = `uniform vec3 spots, inside; uniform float crack, half_, mark, warm, arty; uniform sampler2D art;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.3)); }
float zig(float a) { float t = a * 14.0 / 6.28318, f = abs(fract(t) - 0.5) * 2.0; return (f - 0.5) * 0.16 + (h1(vec2(floor(mod(t, 14.0)), 1.0)) - 0.5) * 0.05; }`;
const PAINT = `
  float a = atan(vB.x, vB.z), y = vB.y / 0.36, z = y - zig(a); if (half_ > 0.5 ? z < 0.0 : (half_ < -0.5 && z > 0.0)) discard;
  vec2 g = vec2(a * 9.0 / 6.28318, y * 2.6); vec2 c = floor(g), f = fract(g) - 0.5; float id = h1(vec2(mod(c.x + 9.0, 9.0), c.y)), taper = sqrt(max(0.05, 1.0 - y * y * 0.8)); vec2 o = (vec2(id, fract(id * 13.0)) - 0.5) * 0.35; vec2 q = (f - o) * vec2(taper, 1.0); float s = length(q), k = 0.20 + 0.10 * fract(id * 7.0);
  if (mark > 1.5) s = length(vec2(q.x, q.y - sqrt(abs(q.x)) * 0.28 + 0.04)); else if (mark > 0.5) { float b = atan(q.x, q.y); s *= 1.0 + 0.28 * cos(b * 5.0 + 3.14159) ; }
  base = mix(base, spots, smoothstep(k + 0.02, k - 0.02, s) * step(0.25, id));
  if (arty > 0.5) { vec4 t = texture2D(art, vec2(a / 6.28318 + 0.5, y / 2.56 + 0.5)); if (t.a > 0.004) { base = mix(base, pow(t.rgb / t.a, vec3(2.2)), t.a); shine *= 1.0 - 0.45 * t.a; } }
  float r = 1.0, r2 = 1.0; vec2 v = vec2(a * 12.0 / 6.28318, y * 3.4), vi = floor(v), vf = fract(v); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 n = vec2(float(i), float(j)), w = n + h2(vec2(mod(vi.x + n.x + 12.0, 12.0), vi.y + n.y)) - vf; float d = dot(w, w); if (d < r) { r2 = r; r = d; } else r2 = min(r2, d); }
  float line = sqrt(r2) - sqrt(r), front = abs(a) / 3.14159, reach = crack * 1.5 - front * 0.8 - abs(y) * 0.75, w1 = 0.13 * clamp(reach, 0.0, 0.7);
  float cr = max(smoothstep(w1, w1 * 0.35, line) * step(0.001, w1), smoothstep(1.0, 0.4, abs(z) / (0.045 * clamp(crack * 2.2 - front * 1.2, 0.0001, 1.0))) * step(0.02, crack * 2.2 - front * 1.2));
  if (gl_FrontFacing) { base = mix(base, inside * 0.35, cr); extra += inside * cr * (0.9 + 0.5 * warm); extra += inside * warm * 0.10; } else { base = vec3(1.0, 0.95, 0.88); extra += inside * 0.12; shine = 0.2; }`;
export class Egg {
  constructor(scene) {
    this.group = new Group(); this.group.visible = false; scene.add(this.group); const geo = eggShape(0.36); this.u = { spots: { value: new Color() }, inside: { value: new Color() }, crack: { value: 0 }, mark: { value: 0 }, warm: { value: 0 }, arty: { value: 0 }, art: { value: null } }; this.skins = [1, -1].map(h => { const m = new Mesh(geo, vinyl({ side: 2, gloss: 1, pars: PARS, paint: PAINT, uniforms: { ...this.u, half_: { value: h } } })); m.castShadow = true; m.p = new Vector3(); m.v = new Vector3(); m.w = new Vector3(); this.group.add(m); return m; }); this.wob = 0; this.wv = 0; this.open = false;
  }
  dress(f) { for (const s of this.skins) { s.material.uniforms.color.value.set(f.egg[0]); s.position.set(0, 0, 0); s.rotation.set(0, 0, 0); s.v.set(0, 0, 0); s.visible = true; s.scale.setScalar(1); } this.u.spots.value.set(f.egg[1]); this.u.inside.value.set(f.mane[0]).lerp(new Color('#ffffff'), 0.15); this.u.mark.value = f.mark; this.u.crack.value = 0; this.u.warm.value = 0; this.u.arty.value = 0; this.crackTo = 0; this.open = false; this.group.visible = true; this.group.scale.setScalar(1); this.t = 0; }
  knock() { this.wv += (Math.random() < 0.5 ? -1 : 1) * 5; }
  pop() { this.open = true; this.skins[0].v.set(-0.7, 3.4, -0.9); this.skins[0].w.set(-2, 0, 3); this.skins[1].v.set(0, 0, 0); }
  update(dt, t) {
    if (!this.group.visible) return; this.t += dt; this.wv += (-this.wob * 160 - this.wv * 5) * dt; this.wob += this.wv * dt; const idle = this.open ? 0 : Math.max(0, Math.sin(t * 1.3)) ** 8 * Math.sin(t * 22) * 0.07; this.group.rotation.z = this.wob + idle; this.u.crack.value += ((this.crackTo || 0) - this.u.crack.value) * Math.min(1, dt * 9); this.u.warm.value = (this.crackTo || 0) * (0.7 + 0.3 * Math.sin(t * 2));
    if (this.open) { const a = this.skins[0]; a.v.y -= 7 * dt; a.position.addScaledVector(a.v, dt); a.rotation.x += a.w.x * dt; a.rotation.z += a.w.z * dt; if (a.position.y < -0.25 && a.v.y < 0) { a.v.y *= -0.35; a.v.x *= 0.6; a.w.multiplyScalar(0.5); a.position.y = -0.25; } this.fade = (this.fade || 0) + dt; if (this.fade > 2.2) { const k = Math.max(0, 1 - (this.fade - 2.2) * 1.6); for (const s of this.skins) s.scale.setScalar(k); if (!k) { this.group.visible = false; this.fade = 0; } } }
  }
}
