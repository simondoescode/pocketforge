// Two robots race each other, as two phones would, with a tenth of a second between them.   node race.mjs [races] [seconds]
// Checks that both have the same road and traffic, that the cars don't sit inside each other, and that the lead changes hands.
import { mkdtempSync, copyFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const app = join(dirname(fileURLToPath(import.meta.url)), '../../apps/gumball'), dir = mkdtempSync(join(tmpdir(), 'gum-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); for (const f of ['sim.js', 'road.js', 'tricks.js', 'race.js']) copyFileSync(join(app, f), join(dir, f));
const { Race } = await import(pathToFileURL(join(dir, 'race.js'))), { robot } = await import(pathToFileURL(join(dir, 'sim.js'))), races = +process.argv[2] || 6, secs = +process.argv[3] || 180, LAG = 6, LOOSE = ['coin', 'nitro', 'power'];
let bad = 0;
for (let seed = 1; seed <= races; seed++) {
  const S = [0, 1].map(side => new Race({ seed, side })), B = [robot(S[0], 1), robot(S[1], 0.75)], q = [[], []], n = {}; let lead = 0, swaps = 0, inside = 0, most = 0, run = 0, seen = 0, odd = 0;
  for (let i = 0; i < 60 * secs; i++) {
    S.forEach((s, k) => { const o = S[1 - k]; q[k].push({ s: o.s, x: o.x, h: o.h, v: o.v, vx: o.vx, strong: o.strong, size: o.size, wave: o.power.chord > 0 ? o.wave : 0 }); if (q[k].length > LAG) { const r = q[k].shift(); r.waved = s.rival?.waved; r.s += r.v * LAG / 60; r.x += r.vx * LAG / 60 * 0.6; s.rival = r; } });
    S.forEach((s, k) => { s.events.length = 0; s.step(1 / 60, B[k](1 / 60)); for (const e of s.events) n[e.e] = (n[e.e] || 0) + 1; const l = s.out.splice(0); if (l.length) S[1 - k].take2(l); if (![s.s, s.x, s.v].every(Number.isFinite)) bad++; });
    const d = S[0].s - S[1].s; if (Math.abs(d) > 5 && Math.sign(d) !== lead) { if (lead) swaps++; lead = Math.sign(d); } most = Math.max(most, Math.abs(d));
    if (Math.abs(d) < 3 && Math.abs(S[0].x - S[1].x) < 1.4 && Math.abs(S[0].h - S[1].h) < 1.4) { inside++; run = Math.max(run, inside); } else inside = 0;
    if (i % 60 === 0) { const list = s => new Map(s.things.filter(t => t.key && !t.gone && !LOOSE.includes(t.kind) && t.s > Math.max(S[0].s, S[1].s) + 5 && t.s < Math.min(S[0].s, S[1].s) + 250).map(t => [t.key, t])), a = list(S[0]), b = list(S[1]); for (const k of new Set([...a.keys(), ...b.keys()])) { seen++; const t = a.get(k), u = b.get(k); if (!t || !u || t.kind !== u.kind || Math.abs(t.s - u.s) > 0.5) odd++; } }
  }
  if (odd > seen * 0.01 || run > 30) bad++;
  console.log(`race ${seed}: ${S.map(s => `${Math.round(s.s)} m, ${s.points} points`).join(' | ')} · lead changed ${swaps} times, biggest gap ${Math.round(most)} m · longest inside each other ${(run / 60).toFixed(2)} s · ${seen} things compared, ${odd} different · knocks ${n.shoved || 0}, flattened ${n.flattened || 0}, crashes ${n.crash || 0}`);
}
console.log(bad ? bad + ' need work' : 'all good');
