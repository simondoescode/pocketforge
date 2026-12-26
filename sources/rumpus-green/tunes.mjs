// Plays every tune into a WAV file, much faster than real time, to listen to or to measure. No sound card needed.
// From the repo root: CHROME=/path/to/chrome node sources/rumpus-green/tunes.mjs outdir [seconds] [tune,tune], or: tunes.mjs - mix
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync } from 'node:fs';
const [, , out = '/tmp/tunes', secs = '60', only = ''] = process.argv; if (out !== '-') mkdirSync(out, { recursive: true }); process.argv[2] = '.'; process.argv[3] = '8133';
const { server } = await import('../pf-link/test/serve.mjs'), { chromium } = createRequire(new URL('../pf-link/', import.meta.url))('playwright-core');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('http://localhost:8133/apps/rumpus-green/manifest.webmanifest');
if (secs === 'mix') {                                // what the three parts of every tune measure, and the numbers for MIX that would level them
  console.log(await p.evaluate(async () => {
    const { Band, TUNES } = await import('/apps/rumpus-green/music.js'), want = { lead: -16, back: -18.5, drum: -21 }, soft = { snow1: -34, haunt1: -24 }, out = [];
    for (const id in TUNES) { const mix = []; for (const w in want) { const c = new OfflineAudioContext(1, 32000 * 40, 32000), B = new Band(c, c.destination); B.want = ''; B.play(id); B.next = 0.01; B.run(0.02); for (const q in want) if (q !== w) B[q].gain.value = 0; const now = B[w].gain.value; B.bar = 2; B.step = 0; B.run(40); const a = (await c.startRendering()).getChannelData(0); let e = 0; for (const v of a) e += v * v; const db = 10 * Math.log10(e / a.length); mix.push([db.toFixed(1), (now * 10 ** (((w === 'drum' && soft[id]) || want[w]) / 20 - db / 20)).toFixed(2)]); } out.push(`${id}: [${mix.map(m => m[1]).join(', ')}],`.padEnd(34) + mix.map(m => m[0]).join('  ')); }
    return out.join('\n');
  })); await b.close(); process.exit();
}
const names = await p.evaluate(async () => Object.keys((await import('/apps/rumpus-green/music.js')).TUNES));
for (const id of names.filter(n => !only || only.split(',').some(o => o.split(':')[0] === n))) {
  const mood = (only.split(',').find(o => o.startsWith(id + ':')) || '').split(':')[1] || '';       // pier1:race, pier1:last, pier1:hush
  const r = await p.evaluate(async ([id, secs, mood]) => {
    const { Band } = await import('/apps/rumpus-green/music.js'), c = new OfflineAudioContext(1, 32000 * secs, 32000), g = c.createGain(); g.gain.value = 0.32; g.connect(c.destination);
    const t0 = performance.now(), band = new Band(c, g); band.want = ''; band.play(id); band.mood({ race: mood === 'race' || mood === 'last', last: mood === 'last', quiet: mood === 'hush' ? 1 : 0 }); const need = band.todo.length; band.bake(1e9); const t1 = performance.now(); band.next = 0.05; band.run(secs);
    const a = (await c.startRendering()).getChannelData(0), v = new Int16Array(a.length); let top = 0; for (let i = 0; i < a.length; i++) { top = Math.max(top, Math.abs(a[i])); v[i] = Math.max(-1, Math.min(1, a[i])) * 32767; } const u = new Uint8Array(v.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return [btoa(s), need, Math.round(t1 - t0), top];
  }, [id, +secs, mood]);
  const d = Buffer.from(r[0], 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(32000, 24); h.writeUInt32LE(64000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
  writeFileSync(`${out}/${id}${mood && '-' + mood}.wav`, Buffer.concat([h, d])); let e = 0; for (let i = 0; i < d.length; i += 2) e += (d.readInt16LE(i) / 32768) ** 2;
  console.log(id.padEnd(9), mood.padEnd(5), 'loudness', (10 * Math.log10(e / (d.length / 2))).toFixed(1), 'dB, peak', r[3].toFixed(2), '|', r[1], 'sounds made in', r[2], 'ms');
}
await b.close(); server.close(); process.exit();
