// Renders every sound without playing it, and checks that each is heard and none is too loud.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch (e) { pw = createRequire('/opt/')('playwright'); }
const br = await pw.chromium.launch(), p = await br.newPage(), src = readFileSync(new URL('../../apps/glitter-jars/sound.js', import.meta.url), 'utf8');
const got = await p.evaluate(async src => {
  let now; window.AudioContext = class { constructor() { return now = Object.defineProperty(new OfflineAudioContext(2, 44100 * 4, 44100), 'state', { get: () => 'running' }); } };
  const { createSound } = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))), out = [];
  for (const [name, o] of [['lift'], ['pour', { n: 3, secs: .33, from: .2, to: .8, wait: .14 }], ['pour', { n: 3, secs: .33, from: .2, to: .8, wait: .03, undo: true }], ['land', { c: 0 }], ['land', { c: 9 }], ['cork', { step: 0 }], ['cork', { step: 5 }], ['tip', { n: 4 }], ['clear'], ['no'], ['tap'], ['sealed']]) {
    const s = createSound(); s.unlock(); s.play(name, o); const d = (await now.startRendering()).getChannelData(0); let peak = 0, sum = 0, last = 0; d.forEach((v, i) => { peak = Math.max(peak, Math.abs(v)); sum += v * v; if (Math.abs(v) > .003) last = i; }); out.push([name + (o?.undo ? ' back' : ''), peak, last / 44100]);
  }
  return out;
}, src);
let bad = 0; for (const [n, peak, len] of got) { const ok = peak > .02 && peak < .9; bad += !ok; console.log(ok ? '  ok ' : 'WRONG', n.padEnd(10), 'peak', peak.toFixed(2), 'lasts', len.toFixed(2)); } await br.close(); process.exit(bad ? 1 : 0);
