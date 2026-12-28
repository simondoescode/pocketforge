// Plays Squint with a finger, and tries the pause screen, a refused camera and the back rule. node finger.mjs [folder] [5-8]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url).pathname, out = process.argv[2] || '/tmp/squint-finger'; mkdirSync(out, { recursive: true });
const [first, final] = (process.argv.find(a => /^\d+-\d+$/.test(a)) || '1-12').split('-').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/json' };
const server = createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; try { const b = readFileSync(join(root, f)); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(k => server.listen(0, k));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true })).newPage(), wrong = [];
p.on('pageerror', e => wrong.push(String(e)));
const check = (ok, what) => { console.log(ok ? '  ok ' : 'WRONG', what); if (!ok) wrong.push(what); };
const until = f => p.waitForFunction(f, null, { timeout: 30000, polling: 100 }), shot = n => p.screenshot({ path: `${out}/${n}.png` }), st = () => p.evaluate(() => ({ ...__squint.state }));
await p.goto(`http://localhost:${server.address().port}/apps/squint/?debug&level=${first}`);
await p.waitForTimeout(600); await shot('home');
await p.click('#start'); await until(() => !document.getElementById('why').hidden); await shot('refused'); check((await st()).screen === 'home', 'no camera: says why and stays on the first screen');
await p.click('#group'); await p.click('#many button:nth-child(3)'); await p.click('#mine'); await until(() => !document.getElementById('touch3').hidden); await shot('pass-refused'); check(await p.innerText('#whose') === 'Triangle', 'passing the phone: no camera, says why and offers a finger');
await p.click('#touch3'); await until(() => __squint.state.line); check((await st()).screen === 'play' && await p.evaluate(() => __squint.party.players.length) === 4, 'four can play by finger'); await p.click('#pause'); await p.click('#quit'); check(await p.evaluate(() => !__squint.party), 'stopping ends it');
await p.click('#touch'); await until(() => __squint.state.line); check((await st()).screen === 'play', 'finger play starts');
await p.evaluate(() => pfBack.go()); check((await st()).screen === 'paused', 'back pauses'); await shot('paused');
await p.click('#carry');
let widest = 0;
for (let n = first - 1; n < final && !wrong.length; n++) {
  await p.waitForFunction(n => __squint.state.n === n && !__squint.state.done, n, { timeout: 20000 }); await p.waitForTimeout(1800); if (n === 2 || n === 5) await shot('level' + (n + 1));
  let down = false, held = false; const began = Date.now();
  while (true) {
    const s = await p.evaluate(() => __squint.state); if (s.n !== n || s.done || s.screen !== 'play') break;
    if (Date.now() - began > 40000) { check(false, `level ${n + 1} can be beaten`); break; }
    const r = s.robot; widest = Math.max(widest, Math.hypot(r.x, r.y));
    if (r.away !== undefined) { if (r.away !== held) { held = r.away; if (held) { await p.hover('#away'); await p.mouse.down(); } else await p.mouse.up(); } }
    else { if (r.z !== 35) await p.fill('#dist', String(Math.max(24, r.z))); if (!down) { await p.mouse.move(180, 320); await p.mouse.down(); down = true; } await p.mouse.move(180 + r.x / 18 * 360, 320 - r.y / 22 * 640, { steps: 3 }); }
    await p.waitForTimeout(40);
  }
  await p.mouse.up(); if (!wrong.length) check(true, `level ${n + 1}`);
}
check(Math.atan(widest / 1.3 / 35) * 180 / Math.PI < 10, `never more than 10 degrees from straight on (${(Math.atan(widest / 1.3 / 35) * 180 / Math.PI).toFixed(1)})`);
if (final === 12 && !wrong.length) {
  await until(() => __squint.state.screen === 'end'); await p.waitForTimeout(300); await shot('end');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); check(dl.suggestedFilename() === 'squint-certificate.png', 'the certificate saves');
  await p.click('#homeward'); await p.click('#pick'); await shot('levels'); check(await p.locator('#grid button:enabled').count() === 12, 'every level can be picked');
  await p.click('#grid button:nth-child(5)'); check(await p.innerText('#start') === 'Start from level 5', 'picking level 5'); await p.click('#touch'); await until(() => __squint.state.screen === 'play'); check(await p.evaluate(() => __squint.state.n) === 4, 'starts at level 5');
}
console.log(wrong.length ? wrong : 'all well'); await b.close(); server.close(); process.exit(wrong.length ? 1 : 0);
