// Checks each secret key can be reached: a robot tries lots of slightly different run-ups and reports how often it gets one.
import { build, TRACKS } from '../../apps/vroom-room/levels.js';
import { Car } from '../../apps/vroom-room/physics.js';
const H = 1 / 240; let n = 5; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
TRACKS.forEach(l => {
  const t = build(l); if (!t.key) return;
  let got = 0, near = 99, where = '', cp = 0; t.cps.forEach((c, j) => { if (c.x < t.key.x - 10) cp = j; });
  const tries = 120; let plain = false;
  for (let k = 0; k < tries; k++) {
    const c = new Car(t); c.cp = cp; c.spawn(); const start = c.x, lift = k ? start + rnd() * (t.key.x - start) : 1e9, off = rnd() * 1.2, lean = k ? (rnd() - 0.5) * 1.2 : 0; let gone = 0, back = k % 5 === 4;
    while (c.time < 14 && !c.crashed && (back || c.x < t.key.x + 6)) {
      if (c.x > lift && gone < off) gone += H;
      const past = back && c.x > t.key.x + 3 && c.ground; if (past) c.turned = true;
      const slope = t.zAt(c.x + c.vx * 0.25).a, T = Math.PI * 2; let e = ((slope + lean - c.a) % T + T * 1.5) % T - Math.PI; e -= c.w * 0.12;
      const ev = c.step(H, { gas: !c.turned && !(gone > 0 && gone < off), brake: c.turned, back: !c.ground && e > 0.1, fwd: !c.ground && e < -0.1 });
      const d = Math.hypot(c.x - t.key.x, c.y - t.key.y); if (d < near) { near = d; where = `${(c.x - t.key.x).toFixed(1)},${(c.y - t.key.y).toFixed(1)}`; }
      if (d < 1.7) { got++; if (!k) plain = true; break; }
      if (ev.includes('fell')) break;
    }
  }
  console.log(l.id, l.name, 'key at', t.key.x.toFixed(0), t.key.y.toFixed(1), 'got', got + '/' + tries, plain ? 'even flat out' : '', 'nearest', near.toFixed(1), where);
});
