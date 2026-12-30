// Deals boards by the thousand and checks that each can be won, that its difficulty sits in its wave's range, and that the same seed always
// gives the same board.   node boards.mjs [how many seeds, 1000] [cores, all of them] [twists: only waves 9 to 14, where new kinds of jar arrive]
import * as D from '../../apps/glitter-jars/deal.js';
import * as R from '../../apps/glitter-jars/rules.js';
import * as B from '../../apps/glitter-jars/boards.js';
import { createHash } from 'node:crypto';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
let wrong = 0; const bad = (...a) => { wrong++; console.log('WRONG', ...a); };
// Plays the solver's answer through the real rules, and takes it all back again.
function check(code, name) {
  let b = R.parse(code); const first = JSON.stringify(b.jars), path = D.solve(b.spec, R.plain(b), 40000).path, did = [];
  if (!path) return bad(name, 'cannot be won', code);
  if (b.jars.length > 12) bad(name, 'has more than 12 jars');
  if (b.caps.some(c => c < 3 || c > 5)) bad(name, 'has an odd size');
  for (const [i, k, n] of path) { const p = R.pour(b, i, k); if (!p || p.move[2] !== n) return bad(name, 'the rules and the solver disagree', code); b = p.board; did.push(p.move); }
  if (!R.won(b)) bad(name, 'was not won', code);
  if (b.hid.some(Boolean)) bad(name, 'still has mysteries at the end');
  for (const m of did.reverse()) b = R.unpour(b, m);
  if (JSON.stringify(b.jars) !== first) bad(name, 'undo did not get back to the start');
  return path.length;
}
const many = +process.argv[2] || 1000, cores = +process.argv[3] || cpus().length, twists = process.argv[4] === 'twists';
const KINDS = { '=': 'labelled', '!': 'lidded', '~': 'funnel' };
if (!isMainThread) {
  const { from, step, many, twists } = workerData, by = {}, codes = [];
  for (let i = from; i < many; i += step) {
    const n = twists ? 40 + i % 30 : i % 90, seed = D.mix(i, 5), t = performance.now(), m = D.endless(seed, n), ms = performance.now() - t, w = Math.max(1, D.waveOf(n) - D.easier(n)), spec = D.wave(w, seed);
    const s = by[KINDS[spec.twist] || Math.min(w, 8)] ||= { n: 0, off: 0, bad: 0, ms: 0, top: 0, tries: 0, len: 0 }, len = check(m.code, `seed ${i} board ${n}`), [lo, hi] = spec.band;
    if (spec.twist && !m.code.includes(spec.twist)) bad(m.code, 'has lost its twist');
    s.n++; s.off += m.bad < lo || m.bad > hi; s.bad += m.bad / 2; s.ms += ms; s.top = Math.max(s.top, ms); s.tries += m.tries; s.len += len; codes.push([i, m.code]);
  }
  parentPort.postMessage({ by, codes, wrong });
} else {
const sum = createHash('sha256'), by = {}, codes = [];
await Promise.all(Array.from({ length: cores }, (_, from) => new Promise(done => new Worker(new URL(import.meta.url), { workerData: { from, step: cores, many, twists } }).on('message', m => {
  wrong += m.wrong; codes.push(...m.codes);
  for (const [w, s] of Object.entries(m.by)) { const t = by[w] ||= { n: 0, off: 0, bad: 0, ms: 0, top: 0, tries: 0, len: 0 }; for (const k in s) t[k] = k === 'top' ? Math.max(t.top, s.top) : t[k] + s[k]; }
  done();
}))));
codes.sort((a, b) => a[0] - b[0]).forEach(c => sum.update(c[1]));
for (const [w, s] of Object.entries(by)) console.log(`wave ${w}: ${s.n} boards, ${(s.bad / s.n).toFixed(0)}% stuck, ${(s.len / s.n).toFixed(0)} pours, ${(s.tries / s.n).toFixed(1)} tries, ${(s.ms / s.n).toFixed(0)} ms (most ${s.top.toFixed(0)}), ${s.off} out of range`);
for (let d = 1; d <= 28; d++) { const a = D.daily(20270100 + d); if (a.code !== D.daily(20270100 + d).code) bad('daily', d, 'changed'); check(a.code, 'daily ' + d); sum.update(a.code); }
B.LEARN.forEach(([code], i) => check(code, 'learn ' + (i + 1)));
for (const t in B.LESSONS) check(B.LESSONS[t][0], 'lesson ' + t);
B.SPARE.forEach((l, w) => l.forEach((c, i) => check(c, `spare ${w + 1}.${i}`)));
console.log(`learn ${B.LEARN.length}, spare ${B.SPARE.flat().length}, fingerprint ${sum.digest('hex').slice(0, 16)}`);
console.log(wrong ? wrong + ' wrong' : 'all good'); process.exit(wrong ? 1 : 0);
}
