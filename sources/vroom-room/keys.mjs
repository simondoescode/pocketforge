// Checks each secret key can be fetched and brought home: lots of slightly careless drives try for it, and one that gets it has to
// be able to drive on. Also says when a tidy drive, or holding the pedal down, picks it up without trying. node keys.mjs [1/4]
import { build, TRACKS } from '../../apps/vroom-room/levels.js';
import { Car } from '../../apps/vroom-room/physics.js';
import { pilot, START } from '../../apps/vroom-room/robot.js';
const H = 1 / 240, TURN = Math.PI * 2, [part, parts] = (process.argv[2] || '1/1').split('/').map(Number); let seed = 5, bad = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lean = (c, off) => { const slope = c.t.zAt(c.x + Math.max(1, c.vx * 0.25)).a, e = ((slope + off - c.a) % TURN + TURN * 1.5) % TURN - Math.PI - c.w * 0.12; return { back: !c.ground && e > 0.1, fwd: !c.ground && e < -0.1 }; };
const wild = c => { let cap = 30, until = 0, off = 0; return () => { if (c.time >= until) { until = c.time + 0.6 + rnd() * 1.6; cap = rnd() < 0.35 ? 30 : 8 + rnd() * 9; off = (rnd() - 0.5) * 0.9; } return { gas: c.vx < cap, brake: c.vx > cap + 1.5, ...lean(c, off) }; }; };
// 0 missed it, 1 got it but could not go on, 2 got it and drove on
function go(t, cp, drive) {
  const c = new Car(t, {}); c.clock = START; c.cp = cp; c.spawn(); let next = drive(c), got = 0;
  while (c.time < 60 && c.x < t.finish.x && (got || c.x < t.key.x + 8)) {
    if (c.step(H, next()).includes('fell') || c.crashed) return got ? 1 : 0;
    if (!got && Math.hypot(c.x - t.key.x, c.y - t.key.y) < 1.7) { got = c.time; next = pilot(c); } if (got && c.time > got + 3.5) return 2;
  }
  return got ? 2 : 0;
}
TRACKS.forEach((l, i) => {
  if (i % parts !== part - 1) return; const t = build(l); if (!t.key) { bad++; return console.log(l.id, l.name, 'has no key'); }
  let cp = 0; t.cps.forEach((c, j) => { if (c.x < t.key.x - 18) cp = j; });
  const res = Array.from({ length: 80 }, () => go(t, cp, wild)), got = res.filter(Boolean).length, home = res.filter(r => r === 2).length, easy = [go(t, cp, c => pilot(c)) && 'a tidy drive', go(t, cp, c => () => ({ gas: true, ...lean(c, 0) })) && 'the pedal'].filter(Boolean);
  if (home < 3) bad++; console.log(l.id.padEnd(3), l.name.padEnd(20), 'got', got, 'and home', home, 'of 80', easy.length ? '| also ' + easy.join(' and ') : '', home < 3 ? '<<<' : '');
});
console.log(bad ? bad + ' keys need work' : 'all good');
