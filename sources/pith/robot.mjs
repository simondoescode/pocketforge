// A robot that plays Pith without a screen. It sees the bodies a moment late and aims a little off, like a person.
//   node robot.mjs         plays every level at three skills and prints how it went
//   node robot.mjs stars   also writes the two- and three-star scores to apps/pith/stars.js
//   node robot.mjs modes   Endless, Sixty and Banquet
//   node robot.mjs daily   a week of Today boards
import { writeFileSync } from 'node:fs';
import { Round, random } from '../../apps/pith/rules.js';
import { LEVELS, levelPlan, endlessPlan, sixtyPlan, banquetPlan, dailyPlan } from '../../apps/pith/levels.js';

const SKILL = { new: { see: 0.6, aim: 0.42, rest: 0.75, many: 0.25, cuts: 2, sure: 0.22 }, fair: { see: 0.34, aim: 0.2, rest: 0.42, many: 0.6, cuts: 3, sure: 0.12 }, good: { see: 0.2, aim: 0.09, rest: 0.22, many: 1, cuts: 5, sure: 0.05 } };
const W = 2.4, H = 10, DT = 1 / 60;

export function play(plan, skill, seed, limit = 400, quarters = false) {
  const s = SKILL[skill], R = random(seed * 31 + 7), log = {}, g = () => (R() + R() + R() - 1.5) * 0.95;
  const r = new Round(plan, W, H, (n) => { log[n] = (log[n] || 0) + 1; }, seed); let rest = 0, swipe = null, turned = false, seen = new Map(), real = 0;
  while (!r.over && real < limit) {
    r.step(DT); real += DT;
    for (const b of r.bodies) if (!seen.has(b.id)) seen.set(b.id, real);
    if (swipe) {   // carry on along the swipe at a finger's speed
      const [x, y, dx, dy, left] = swipe, go = Math.min(left, 26 * DT), nx = x + dx * go, ny = y + dy * go; r.move(x, y, nx, ny, { x: dx, y: dy, speed: 26 }); swipe = left - go > 0.01 ? [nx, ny, dx, dy, left - go] : null; if (!swipe) {
        // Turning back: without lifting, come across the halves this swing has just made.
        const h = quarters && !turned && r.bodies.find(b => b.turn?.s === r.stroke && b.vy > -H * 0.5); if (h) { turned = true; const q = [h.x + g() * s.aim - nx, h.y + g() * s.aim - ny], l = Math.hypot(...q) || 1; swipe = [nx, ny, q[0] / l, q[1] / l, l + h.r]; } else { r.up(); rest = s.rest; turned = false; }
      } continue;
    }
    if ((rest -= DT) > 0) continue;
    // The Centrepiece: open it, then slice the face at even angles, as well as this player can.
    const B = r.big; if (B && (B.phase === 'whole' && B.t > s.see || B.phase === 'carve' && B.cuts.length < (B.order / 2 || s.cuts))) { const m = B.order / 2 || s.cuts, a = B.phase === 'whole' ? 0.2 : 0.3 + Math.PI * (B.aimed = (B.aimed || 0) + 1) / m + g() * s.sure, d = [Math.cos(a), Math.sin(a)], e = g() * s.aim * 0.6, l = B.r + 0.6; r.down(); swipe = [-d[0] * l - d[1] * e, B.y - d[1] * l + d[0] * e, d[0], d[1], l * 2]; continue; }
    const wanted = b => !b.piece && b.k !== 'stone' && (!r.want || b.k === r.want || b.due || b.bonus);
    const ready = r.bodies.filter(b => wanted(b) && real - seen.get(b.id) > s.see && b.y > -H * 0.36 && (b.vy < H * 0.55 || b.y > 0)); if (!ready.length) continue;
    if (r.last?.armed && ready[0].bonus) continue;
    // Wait for a group to gather unless something is about to be lost.
    const falling = ready.some(b => b.vy < -H * 0.12), peers = r.bodies.filter(b => wanted(b) && b.vy > 0).length; if (!falling && peers > ready.length && R() < s.many) continue;
    const lead = 0.05, at = b => [b.x + b.vx * lead, b.y + b.vy * lead], avoid = r.bodies.filter(b => b.k === 'stone' || (!b.piece && !wanted(b))); let best = null;
    const consider = (p, a, len) => { const d = [Math.cos(a), Math.sin(a)], line = b => { const q = at(b), t = (q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1]; return [Math.abs((q[0] - p[0]) * d[1] - (q[1] - p[1]) * d[0]), Math.abs(t)]; }; if (avoid.some(b => { const [o, t] = line(b); return o < b.r * 0.95 && t < len + b.r; })) return; let v = 0; for (const b of ready) { const [o, t] = line(b); if (o < b.r * 0.8 && t < len) v += (1.4 - o / b.r) * (b.vy < 0 ? 1.4 : 1); } if (!best || v > best.v) best = { v, p, d, len }; };
    for (const b of ready) { const m = r.guide(b); if (m) { consider(at(b), Math.atan2(m[1], m[0]), b.r + 0.5); if (best?.p[0] === at(b)[0]) best.v += 0.6; } for (let i = 0; i < 6; i++) consider(at(b), i / 6 * Math.PI + R() * 0.3, b.r + 0.5); if (R() < s.many) for (const c of ready) if (c !== b) { const p = at(b), q = at(c); consider([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], Math.atan2(q[1] - p[1], q[0] - p[0]), 2.6); } }
    if (!best) continue;
    const e = g() * s.aim, a = Math.atan2(best.d[1], best.d[0]) + g() * s.aim * 0.25, d = [Math.cos(a), Math.sin(a)], x = best.p[0] - d[1] * e - d[0] * best.len, y = best.p[1] + d[0] * e - d[1] * best.len; r.down(); swipe = [x, y, d[0], d[1], best.len * 2];
  }
  return { r, log, real };
}
if (process.argv[1].endsWith('robot.mjs')) {
  const how = process.argv[2], N = 12, mid = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)], out = [];
  if (how === 'daily') for (let d = 20261225; d < 20261232; d++) console.log(d, dailyPlan(d).place.name.padEnd(13), Object.keys(SKILL).map(k => { const q = Array.from({ length: 6 }, (_, i) => play(dailyPlan(d), k, i + 1)); return `${k} ${mid(q.map(v => v.r.score))} finished ${q.filter(v => v.r.edges > 0).length}/6 ${Math.round(mid(q.map(v => v.real)))}s`; }).join(' | '));
  else if (how === 'modes') for (const k in SKILL) {
    const go = (plan, limit) => Array.from({ length: N }, (_, i) => play(plan(i + 1), k, i + 1, limit)), e = go(endlessPlan, 900), x = go(sixtyPlan), b = go(banquetPlan, 600);
    console.log(k, 'endless', mid(e.map(q => q.r.score)), 'pts', mid(e.map(q => Math.round(q.real))), 's', mid(e.map(q => q.r.cuts)), 'fruit | sixty', mid(x.map(q => q.r.score)), '| banquet', mid(b.map(q => q.r.score)), 'pts', mid(b.map(q => q.r.served)), 'served', mid(b.map(q => Math.round(q.real))), 's');
  }
  else for (const l of LEVELS) {
    const row = {}; let secs; for (const k in SKILL) { const runs = Array.from({ length: N }, (_, i) => play(levelPlan(l), k, i + 1, 400, l.goal.kind === 'quarters')); row[k] = [runs.filter(q => !q.r.over).length ? 'STUCK' : '', runs.filter(q => q.r.edges > 0 && q.r.goalMet()).length / N, mid(runs.map(q => q.r.score)), mid(runs.map(q => q.r.progress()[0]))]; secs = Math.round(mid(runs.map(q => q.real))); }
    const f = row.fair, two = Math.round(Math.max(f[2] * 0.75, l.goal.kind === 'score' ? l.goal.n * 1.25 : 0) / 10) * 10, three = Math.max(Math.round(row.good[2] * 0.95 / 10) * 10, two + 100); out.push([two, three]);
    console.log(String(l.i + 1).padStart(2), l.name.padEnd(22), `${secs}s`, 'goal', JSON.stringify(l.goal), Object.entries(row).map(([k, v]) => `${k} ${v[0]}${Math.round(v[1] * 100)}% ${v[2]}pts got${v[3]}`).join(' | '), 'stars', two, three);
  }
  if (how === 'stars') writeFileSync(new URL('../../apps/pith/stars.js', import.meta.url), `// Scores for two and three stars, written by sources/pith/robot.mjs.\nexport const STARS = ${JSON.stringify(out)};\n`);
}
