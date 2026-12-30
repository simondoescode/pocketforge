// Bedtime: brush her, tuck her in, turn off the light. Then the game goes quiet, which is a kind place to stop.
import { Color, Group, Vector3 } from './vendor/three.js';
import { ball, Build, heart, lumpy } from './shapes.js';
import { blob, PLACES } from './room.js';
import { horn, S, say, setMood } from './sound.js';
import { clamp, rand } from './brain.js';
import { besideBed } from './duets.js';
const $ = id => document.getElementById(id), STEPS = ['brush', 'quilt', 'lamp'], [BX, BZ] = PLACES.bed;
const side = (k = 0.45) => innerWidth > innerHeight ? BX - k : BX - 0.1;      // on a tall screen she is in the middle
const PATCH = ['#ffb3d1', '#ffe08a', '#a8e0ff', '#c9b3ff', '#b6ecc9'];
// A patchwork quilt, already draped over someone lying down. It hangs from her hips, so it rises as she breathes.
export function quilt() {
  const g = ball(1, 56, 40), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const a = Math.atan2(z, x); if (y < 0.1) { const k = clamp((0.1 - y) / 1.1, 0, 1), out = 1 + k * 0.30 + Math.sin(a * 9) * 0.035 * k * 3; const l = Math.hypot(x, z) || 1; x = x / l * out; z = z / l * out; y = 0.1 - k * 1.05; } P.setXYZ(i, x * 0.44, y * 0.36, z * 0.56); } g.computeVertexNormals();
  const c = PATCH.map(c => { const q = new Color(c); return `vec3(${[q.r, q.g, q.b].map(v => v.toFixed(3))})`; });
  return new Build().add(g, '#fff', { cloth: 1 }).add(heart(0.055, 0.02, 0.015), '#ffffff', { at: [0, 0.365, 0.05], turn: [-Math.PI / 2, 0, 0], cloth: 1, lit: 0 }).mesh(0.4, { crease: false, side: 2, paint: `vec2 q = (vB.xz + vec2(2.0)) / 0.16, f = abs(fract(q) - 0.5) * 2.0; float k = mod(floor(q.x) * 2.0 + floor(q.y) * 3.0, 5.0), e = max(f.x, f.y), on = step(length(vB.xz - vec2(0.0, 0.05)), 0.09) * step(0.361, vB.y); vec3 c = k < 0.5 ? ${c[0]} : k < 1.5 ? ${c[1]} : k < 2.5 ? ${c[2]} : k < 3.5 ? ${c[3]} : ${c[4]}; base = mix(c * (1.0 - 0.22 * smoothstep(0.86, 1.0, e)), base, on);` });
}
export const folded = () => { const b = new Build(); for (let i = 0; i < 3; i++) b.add(lumpy(0.3, 0.02, 3), PATCH[i], { at: [0, i * 0.12, 0], size: [1.1, 0.26, 0.75], cloth: 1 }); return b.add(heart(0.08, 0.03, 0.02), '#ffffff', { at: [0, 0.24, 0.24] }).mesh(0.5); };
export class Bedtime {
  constructor(w) { this.w = w; this.on = false; $('steps').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.classList.contains('now')) this.help(); }); const s = $('sun'); let t; const off = () => { clearTimeout(t); s.classList.remove('held'); }; s.addEventListener('pointerdown', () => { if (!this.held) return; s.classList.add('held'); t = setTimeout(() => { off(); this.wake(); }, 1200); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) s.addEventListener(e, off); s.addEventListener('click', () => { if (!this.held) this.wake(); }); s.addEventListener('contextmenu', e => e.preventDefault()); s.addEventListener('keydown', e => { if (e.key === 'Enter' && this.held) this.wake(); }); }
  icons() { $('steps').replaceChildren(...STEPS.map(k => { const b = document.createElement('button'); b.setAttribute('aria-label', { brush: 'Brush her', quilt: 'Tuck her in', lamp: 'Turn off the light' }[k]); b.append(this.w.img(k)); return b; })); }
  // held: the grown-ups' timer began this, so waking her takes a long press.
  start(held) {
    const w = this.w; if (this.on || w.mode !== 'room') return; this.on = true; this.held = !!held; w.open(null); w.play.tidy(); if (w.tool) w.brushOff(); w.clearDish(true); w.brain.grant('moon'); w.showWish(null); w.brain.wish = null; w.mode = 'bed'; document.body.classList.add('away'); this.step = -1; this.t = 0; setMood({ style: 'lull', fade: 1 });
    if (!w.room.things.bed) { this.mat = new Group(); this.mat.add(new Build().add(ball(0.7, 44, 30), '#ffe3ee', { at: [0, 0.17, 0], size: [1.15, 0.25, 0.85], cloth: 1 }).add(ball(0.24), '#ffffff', { at: [-0.5, 0.36, 0], size: [0.9, 0.36, 1.3], cloth: 1 }).mesh(0.5), blob(2, 1.5, 0.5)); this.mat.position.set(BX, 0, BZ); w.stage.scene.add(this.mat); } if (w.room.things.lamp) w.room.lampOn = 1; $('steps').hidden = false; this.next();
  }
  next() {
    const w = this.w, b = w.brain; this.step++; this.wait = 0; [...$('steps').children].forEach((c, i) => { c.className = i < this.step ? 'done' : i === this.step ? 'now' : ''; });
    if (this.step === 0) { w.tool = 'brush'; w.brushed = 0; w.holdBrush(); w.view(0.75, 0.2, 6.0, 9e9); b.run((function* () { yield* b.go(0.75, 0.55); yield* b.turn(0); say('yawn'); b.jx = { mouth: 1, lid: 1, nod: -0.3, smile: 0 }; yield 0.9; while (true) { b.jx = { lid: 0.3, happy: 0.45 }; yield 1; } })(), 'bed'); }
    if (this.step === 1) { w.view(side(), -0.8, 5.6, 9e9); this.lying = false; const g = this; b.run((function* () { say('hum'); b.jx = { lid: 1, happy: 1 }; yield 0.6; b.jx = {}; if (w.mate) w.brain2.run(besideBed(w.brain2), 'duet'); yield* b.climb(); g.lying = true; g.wait = 0; while (true) { b.jx = { lid: 0.42, happy: 0.45 }; yield 1.4; } })(), 'bed'); }
    if (this.step === 2) { w.view(side(0.8), -0.9, 6.6, 9e9); w.u.pose = 'sleep'; say('sigh'); w.fx.burst('heart', w.u.headAt(new Vector3()), 5, { color: '#ff8fb4', speed: 1 }); w.love(3, 2); }
  }
  help() { if (this.step === 0) { this.brushed(); } else if (this.step === 1 && this.lying) this.pull = 1; else if (this.step === 2) this.dark(); }
  brushed() { const w = this.w; w.brushOff(); w.shine = 40; S.sparkle(); w.fx.burst('spark', w.u.headAt(new Vector3()), 10, { color: ['#fff', '#fff3b0', '#ffd0ec'], size: 0.22, speed: 0.9, g: -0.5 }); w.love(3, 3); this.next(); }
  // The quilt comes up as far as the finger has pulled it.
  drag(d) { if (this.step !== 1 || !this.lying) return; this.up = clamp((this.up || 0) + d / 170, 0, 1); if (this.up > 0.55) this.pull = 1; }
  down(x, y) { this.wait = 0; if (this.step === 1 && this.lying) { this.drag(30); S.rustle(); } else if (this.step === 2) { const w = this.w, [a, b] = w.stage.screen(new Vector3(PLACES.lamp[0], 1, PLACES.lamp[1] + 0.2)); if (Math.hypot(a - x, b - y) < w.stage.h * 0.2) this.dark(); } else if (this.step === 3) { const w = this.w; if (w.brain.hit(x, y)) say('sigh'); w.fx.add('star', w.stage.plane(x, y, 0.5), { size: 0.12, color: '#fff3b0', v: new Vector3(0, 0.12, 0), life: 2.4, drag: 0.2, alpha: 0.8 }); } }
  dark() { const w = this.w; if (this.step !== 2) return; this.step = 3; this.t = 0; S.lamp(); horn(0); w.room.lampOn = 0; $('steps').hidden = true; w.night(true); setMood({ style: 'lull' }); w.view(side(), -0.75, 6.0, 9e9); document.body.classList.add('night'); if (this.held) { w.save.asleep = Date.now(); } w.played = 0; w.write(); }
  update(dt) {
    if (!this.on) return; const w = this.w, u = w.u; this.t += dt; this.wait += dt; if (this.pull && this.up < 1) this.up = Math.min(1, (this.up || 0) + dt * 1.4);
    if (this.step === 1 && this.lying && !this.q) { this.q = quilt(); this.up = 0; this.pull = 0; const o = this.q; o.g = new Group(); o.g.position.copy(u.bind.hips).negate(); o.g.add(o); u.bones.hips.add(o.g); }
    if (this.q) { const k = this.up, e = k * k * (3 - 2 * k); this.q.position.set(0, 0.44, -0.62 + e * 0.50); this.q.scale.set(0.75 + 0.25 * e, 0.35 + 0.65 * e, 0.35 + 0.65 * e); if (k >= 1 && this.step === 1) { S.sparkle(); this.next(); } }
    if (this.step < 3 && this.wait > (this.held ? 14 : 30) && (this.step !== 1 || this.lying)) { this.wait = 0; this.help(); }
    if (this.step === 3) { setMood({ fade: clamp(1 - (this.t - 25) / 45, 0, 1) }); if ((this.z = (this.z || 0) - dt) < 0) { this.z = 2.1; w.fx.add('zed', u.headAt(new Vector3()).add(new Vector3(-0.1, 0.45, 0.1)), { size: rand(0.15, 0.26), color: '#ffffff', v: new Vector3(-0.12, 0.34, 0), life: 2.8, sway: 0.25, drag: 0.1, alpha: 0.8 }); } if ($('sun').hidden && this.t > 6) $('sun').hidden = false; $('sun').classList.toggle('hold', this.held); }
  }
  // Straight to sleep, for when the page is opened again soon after the timer's bedtime.
  resume() { this.start(true); const w = this.w, u = w.u; w.brushOff(); this.step = 1; w.brain.run(w.brain.asleep(), 'bed'); if (w.mate) w.brain2.run(besideBed(w.brain2), 'duet'); this.lying = true; this.update(0.01); this.up = 1; this.step = 2; this.dark(); }
  get dozing() { return this.on && this.step === 3 && this.t > 70; }
  wake() {
    const w = this.w; if (!this.on || this.step !== 3 || this.waking) return; this.waking = true; $('sun').hidden = true; w.fade(() => { this.clear(); w.save.asleep = 0; w.keep(); w.mode = 'room'; w.viewOff(); w.brain.run(w.brain.waking(), 'wake'); });
  }
  clear() { const w = this.w; this.on = this.waking = false; if (this.q) { this.q.g.parent.remove(this.q.g); this.q.geometry.dispose(); this.q = null; } if (this.mat) { w.stage.scene.remove(this.mat); this.mat = null; } this.up = this.pull = 0; this.lying = false; if (w.room.things.lamp) w.room.lampOn = 1; document.body.classList.remove('away', 'night'); $('steps').hidden = $('sun').hidden = true; setMood({ style: 'room', fade: 1 }); }
}
