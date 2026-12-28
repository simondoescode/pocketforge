// Plays Squint with a pretend face: a photo moved about in front of a pretend camera, through the real tracker.
//   node face.mjs [folder for pictures] [slow] [tablet] [offline] [5-8]
// "slow" makes the processor four times slower, "tablet" is a big sideways screen, "offline" pulls the plug once it has loaded, "5-8" plays only those levels.
// Needs Playwright. The photo is Google's own MediaPipe test picture, fetched when the test runs and not kept.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url).pathname, out = process.argv[2] || '/tmp/squint', [slow, tablet, offline] = ['slow', 'tablet', 'offline'].map(w => process.argv.includes(w)), [first, final] = (process.argv.find(a => /^\d+-\d+$/.test(a)) || '1-12').split('-').map(Number);
mkdirSync(out, { recursive: true });
const photo = execFileSync('curl', ['-sf', 'https://storage.googleapis.com/mediapipe-assets/portrait.jpg'], { maxBuffer: 1e8 }).toString('base64');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/json' };
const server = createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; try { const b = readFileSync(join(root, f)); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(k => server.listen(0, k));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const c = await b.newContext({ viewport: tablet ? { width: 1280, height: 768 } : { width: 390, height: 844 }, deviceScaleFactor: 1 }), p = await c.newPage(), wrong = [];
p.on('pageerror', e => wrong.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/XNNPACK|INFO/.test(m.text())) wrong.push(m.text()); });
await p.addInitScript(photo => {
  // Where the head is, in the picture's pixels, and how big. Straight on is 0, 0, 1.
  window.__face = { x: 0, y: 0, k: 1, on: true };
  navigator.mediaDevices.getUserMedia = async () => {
    const cv = Object.assign(document.createElement('canvas'), { width: 480, height: 640 }), g = cv.getContext('2d'), im = new Image();
    im.src = 'data:image/jpeg;base64,' + photo; await im.decode();
    const now = { ...window.__face };
    const id = setInterval(() => {
      const f = window.__face; for (const k of ['x', 'y', 'k']) now[k] += (f[k] - now[k]) * 0.12;
      g.fillStyle = '#556'; g.fillRect(0, 0, 480, 640);
      if (f.on) { const s = 0.62 * now.k; g.drawImage(im, 240 + now.x - 410 * s, 300 + now.y - 300 * s, 820 * s, 1024 * s); }
    }, 33);
    const s = cv.captureStream(30); s.getTracks()[0].addEventListener('ended', () => clearInterval(id)); window.__off = () => s.getTracks().every(t => t.readyState === 'ended'); return s;
  };
}, photo);
if (slow) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
const check = (ok, what) => { console.log(ok ? '  ok ' : 'WRONG', what); if (!ok) wrong.push(what); };
const st = () => p.evaluate(() => ({ ...__squint.state, eye: { ...__squint.eye }, seen: __squint.head.seen, zero: __squint.head.zero, ms: __squint.head.ms, scale: __squint.g.scale }));
const until = (f, ms = 40000) => p.waitForFunction(f, null, { timeout: ms, polling: 100 });
const face = f => p.evaluate(f => Object.assign(__face, f), f);
const shot = n => p.screenshot({ path: `${out}/${n}.png` });
await p.goto(`http://localhost:${server.address().port}/apps/squint/?debug&level=${first}`);
if (offline) {
  await p.evaluate(async () => { await navigator.serviceWorker.ready; while (!navigator.serviceWorker.controller) await new Promise(k => setTimeout(k, 100)); });
  server.closeAllConnections(); await new Promise(k => server.close(k)); await p.reload(); console.log('     server gone, page reloaded');
}
await p.waitForTimeout(1200); await shot('home');
await p.check('#photos');
const t0 = Date.now(); await p.click('#start'); await p.waitForTimeout(300);
await until(() => __squint.state.screen === 'play'); console.log('     from Start to playing', Date.now() - t0, 'ms');
// To the player's right is the picture's left.
const px = v => v / 35 / 1.3 * 608; let s;
if (first === 1) {
  await p.waitForTimeout(1500); s = await st();
  check(Math.hypot(s.eye.x, s.eye.y) < 1.2 && Math.abs(s.eye.z - 35) < 2, `straight on reads as the middle (${s.eye.x.toFixed(2)}, ${s.eye.y.toFixed(2)}, ${s.eye.z.toFixed(1)})`);
  await face({ x: px(4) }); await p.waitForTimeout(1500); s = await st(); check(Math.abs(s.eye.x + 4) < 1.2, `moving left goes left (${s.eye.x.toFixed(2)}, wanted about -4)`);
  await face({ x: 0 }); await p.waitForTimeout(1000);
  await face({ on: false }); await p.waitForTimeout(1600); check(await p.isVisible('#note'), 'says so when the face is lost'); await face({ on: true }); await p.waitForTimeout(1200); check(!await p.isVisible('#note'), 'and finds it again');
}
// Each level knows how it can be beaten, and the face does that.
for (let n = first - 1; n < final; n++) {
  await p.waitForFunction(n => __squint.state.n === n && !__squint.state.done, n, { timeout: 20000 }); await face({ x: 0, y: 0, k: 1, on: true });
  await p.waitForTimeout(3600); await shot(`${n + 1}a`); const began = Date.now(); let half = false;
  while (true) {
    s = await st(); if (s.n !== n || s.done || s.screen !== 'play') break;
    if (Date.now() - began > 60000) { check(false, `level ${n + 1} can be beaten`); break; }
    const r = s.robot; await face({ x: -px(r.x), y: -px(r.y), k: 35 / r.z, on: !r.away });
    if (!half && s.heat > 0.6) { half = true; await shot(`${n + 1}b`); }
    await p.waitForTimeout(50);
  }
  if (wrong.length) break;
  await p.waitForTimeout(500); await shot(`${n + 1}c`); check(true, `level ${n + 1} beaten in ${((Date.now() - began) / 1000).toFixed(1)} s`);
}
s = await st(); console.log('     tracker', s.ms.toFixed(1), 'ms a picture, sharpness', s.scale, 'dignity', s.dignity);
if (final === 12 && !wrong.length) {
  await until(() => __squint.state.screen === 'end'); await p.waitForTimeout(400); await shot('end'); console.log('    ', (await p.textContent('#facts')));
  await p.evaluate(() => document.getElementById('paper').toDataURL()).then(async d => (await import('node:fs')).writeFileSync(`${out}/certificate.png`, Buffer.from(d.split(',')[1], 'base64')));
  check(s.faces === final - first + 1, 'a face for every level'); check(await p.evaluate(() => __off()), 'the camera is off at the end');
}
console.log(wrong.length ? wrong : 'all well'); await b.close(); server.close(); process.exit(wrong.length ? 1 : 0);
