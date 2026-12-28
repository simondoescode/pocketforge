// Pretend players of different skill play whole rounds, to set the star scores and check that all five secrets fit in one round.
import { Round, SECRETS, WORTH, RELOAD } from '../../apps/peck-and-cover/rules.js';
import { camera, panTo, TICK } from '../../apps/peck-and-cover/land.js';
const N = +process.argv[2] || 200;
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random());
// think: seconds between spotting and firing, shake: aim error in radians, view: half the width of the screen in radians
const PLAYERS = { child: { think: 1.7, shake: 0.03, view: 0.45 }, new: { think: 1.15, shake: 0.02, view: 0.45 }, fair: { think: 0.85, shake: 0.013, view: 0.45 }, good: { think: 0.6, shake: 0.009, view: 0.45 }, ace: { think: 0.42, shake: 0.006, view: 0.45 }, seeker: { think: 0.6, shake: 0.009, view: 0.45, secrets: true } };
export function play(seed, p) {
  const r = new Round(seed); let wait = 0.5, want = 0;
  while (!r.over) {
    r.step(1 / 30); r.take(); r.pan += Math.max(-1.2 / 30, Math.min(1.2 / 30, want - r.pan)); wait -= 1 / 30;
    if (r.corks === 0) r.reload(); if (wait > 0 || r.reloading) continue;
    const cam = camera(r.pan), list = [];
    const see = q => { const a = Math.atan2(q.x - cam.x, -(q.z - cam.z)) - cam.a, d = Math.hypot(q.x - cam.x, q.z - cam.z); return { q, a, d, seen: Math.abs(a) < p.view && !r.hidden(cam, q) }; };
    if (p.secrets && !r.show) for (const q of r.props()) if (q.id === 'pipe' && !r.found.includes('tractor') || q.id === 'tap' && !r.wet || q.id === 'crow' && r.crow < 3 || q.id === 'peg' || q.id === 'sail') { const s = see(q); list.push({ ...s, v: 500 / (1 + Math.abs(s.a)) }); }
    for (const b of r.live) { if (b.state !== 'on' && b.state !== 'slip' || b.kind === 'dog' && !b.sheet || b.h < 0.4) continue; const s = see(r.spot(b, cam)); list.push({ ...s, v: WORTH[b.kind] * Math.min(1, s.q.r / s.d / p.shake) / (1 + Math.abs(s.a) * 2) }); }
    list.sort((a, b) => b.v - a.v); const c = list.find(l => l.seen) || null, far = list[0];
    if (far && (!c || far.v > c.v * 2.2)) { want = Math.max(-1, Math.min(1, panTo(far.q.x, far.q.z))); if (!c) continue; }
    if (!c || p.secrets && far && !far.seen && far.v > 100) continue;
    const e = p.shake, dx = c.q.x - cam.x, dy = c.q.y - cam.y, dz = c.q.z - cam.z, a = Math.atan2(dx, -dz) + gauss() * e, h = Math.atan2(dy, Math.hypot(dx, dz)) + gauss() * e;
    r.shoot({ x: Math.sin(a) * Math.cos(h), y: Math.sin(h), z: -Math.cos(a) * Math.cos(h) }, 0.02); wait = p.think * (0.7 + Math.random() * 0.6);
  }
  return r;
}
if (import.meta.url === `file://${process.argv[1]}`) for (const [name, p] of Object.entries(PLAYERS)) {
  const rs = Array.from({ length: N }, (_, i) => play(i * 7919 + 3, p)), s = rs.map(r => r.score).sort((a, b) => a - b), mean = f => (rs.reduce((a, r) => a + f(r), 0) / N).toFixed(1);
  console.log(name.padEnd(7), 'score', s[N * 0.1 | 0], s[N >> 1], s[N * 0.9 | 0], ' shots', mean(r => r.shots), 'hits', mean(r => r.hits), 'secrets', mean(r => r.found.length), 'shows', mean(r => +(r.found.length === SECRETS.length)), 'best run', mean(r => r.best));
}
