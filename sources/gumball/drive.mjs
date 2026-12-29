// A robot plays the game with no screen.   node drive.mjs [drives] [skill]
// It reports how far it gets, how often it is hit, and whether anything on the road could not have been avoided.
import { mkdtempSync, copyFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const app = join(dirname(fileURLToPath(import.meta.url)), '../../apps/gumball'), dir = mkdtempSync(join(tmpdir(), 'gum-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); for (const f of ['road.js', 'tricks.js', 'sim.js']) copyFileSync(join(app, f), join(dir, f));
const { Sim, robot } = await import(pathToFileURL(join(dir, 'sim.js'))), drives = +process.argv[2] || 20, skill = +process.argv[3] || 1;
for (const easy of [true, false]) {
  const rows = []; for (let seed = 1; seed <= drives; seed++) {
    const sim = new Sim({ seed, easy }), drive = robot(sim, skill), n = {}, gearAt = []; let steps = 0, chased = 0;
    while (!sim.over && sim.t < 400) { sim.events.length = 0; sim.step(1 / 60, drive(1 / 60)); for (const e of sim.events) { n[e.e] = (n[e.e] || 0) + 1; if (e.e === 'crash' && process.env.WHY && seed < 4) console.log(seed, 't', sim.t.toFixed(1), 'v', sim.v.toFixed(0), 'x', sim.x.toFixed(1), 'h', sim.h.toFixed(1), e.kind, sim.road.tag(sim.s), sim.things.filter(q => q.hard && q.s > sim.s - 12 && q.s < sim.s + 40).map(q => `${q.kind}@${(q.s - sim.s).toFixed(0)},${q.x.toFixed(1)}>${q.tx.toFixed(1)}${q.gone ? '*' : ''}`).join(' ')); if (e.e === 'crash') n['by ' + e.kind] = (n['by ' + e.kind] || 0) + 1; if (e.e === 'gear' && !gearAt[e.gear]) gearAt[e.gear] = Math.round(sim.t); } if (!Number.isFinite(sim.s + sim.x + sim.h)) throw Error('broken number, seed ' + seed); steps++; if (sim.stars) chased++; }
    n['% of the time chased'] = chased / steps * 100; n['coins banked'] = sim.coins; rows.push({ far: sim.s, t: sim.t, n, gearAt, most: sim.things.length });
  }
  rows.sort((a, b) => a.far - b.far); const sum = {}; for (const r of rows) for (const k in r.n) sum[k] = (sum[k] || 0) + r.n[k] / rows.length; const mid = rows[rows.length >> 1];
  console.log(easy ? 'Just drive' : 'Full metal', '- distance', Math.round(rows[0].far), '/', Math.round(mid.far), '/', Math.round(rows.at(-1).far), 'm, middle time', Math.round(mid.t), 's, gears at', mid.gearAt.slice(1).join(' '), 's'); console.log('  a drive has', Object.entries(sum).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
}
