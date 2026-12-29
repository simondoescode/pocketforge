// Plays every game to the end, on a phone and a tablet, at the easiest and hardest levels, making mistakes on the way.
// node robot.mjs [game] [--shots folder]. Fails on any error, any sentence without a recording, or a game that gets stuck.
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const only = process.argv[2]?.startsWith('--') ? null : process.argv[2], shots = process.argv.includes('--shots') && process.argv.at(-1);
const SIZES = { phone: [390, 844], sideways: [844, 390], tablet: [1000, 600] };
const s = await serve(), b = await chromium.launch(); let bad = 0;
await Promise.all(Object.entries(SIZES).flatMap(([size, [width, height]]) => [1, 3].map(async level => {
  const p = await b.newPage({ viewport: { width, height } }), errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(s.url + '?debug'); await p.waitForFunction('window.__s'); await p.evaluate('__s.pause()');
  for (const id of await p.evaluate('__s.GAMES.map(g => g.id)')) {
    if (only && only !== id) continue; let shot = 0;
    await p.evaluate(([id, level]) => { __s.k.save.level = { [id]: level }; __s.start(__s.GAMES.find(g => g.id === id)); }, [id, level]);
    let asks = 0, wrong = 0, secs = 0, last = -1;
    for (; secs < 900; secs++) {
      const r = await p.evaluate(async () => { await __s.step(1); const S = __s.state, q = __s.k.probe(), a = q.asking; if (S.screen === 'end') return { end: true };
        if (!a) return { round: S.round }; const miss = Math.random() < 0.3, h = q.hits.filter(h => h.key !== 'home' && h.key !== 'again'), t = miss ? h[Math.floor(Math.random() * h.length)] : a.hint?.(); if (t) for (let i = a.q.startsWith('Your turn') ? 1 + Math.floor(Math.random() * 3) : 1; i > 0; i--) { __s.k.down(t.x, t.y); __s.k.up(); await __s.step(0.2); if (i === 1 && a.q.startsWith('Your turn')) await __s.step(2); } const lost = t && !miss && !h.some(h => Math.hypot(h.x - t.x, h.y - t.y) < h.r); return { round: S.round, asked: true, miss, lost: lost && a.q }; });
      if (r.end) break; if (r.lost) errors.push(`${id}: nothing to touch where the hand points, for “${r.lost}”`); if (r.asked) { asks++; if (r.miss) wrong++; }
      if (shots && r.asked && r.round !== last) { last = r.round; await p.screenshot({ path: `${shots}/${id}-${size}-${level}-${++shot}.png` }); }
    }
    if (secs >= 900) errors.push(`${id} got stuck: ` + await p.evaluate('__s.k.caption?.text'));
    if (shots && id === 'bus') { await p.evaluate('__s.step(6)'); await p.screenshot({ path: `${shots}/end-${size}-${level}.png` }); }
    console.log(size, 'level', level, id, `${secs}s of play, ${asks} answers, ${wrong} random`); await p.evaluate('__s.k.clear()');
  }
  const missing = await p.evaluate('[...__s.k.missing]'); if (missing.length) errors.push('no recording for: ' + missing.join(' | '));
  if (errors.length) { bad++; console.log('FAILED', size, level, [...new Set(errors)].join('\n  ')); } await p.close();
})));
await b.close(); s.close(); process.exit(bad ? 1 : 0);
