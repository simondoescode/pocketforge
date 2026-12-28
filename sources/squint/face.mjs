// Plays Squint with a pretend 3D head (head.mjs) in front of a pretend camera, through the real tracker. It leans, nods, shakes and turns away.
//   node face.mjs [folder for pictures] [slow] [tablet] [offline] [party] [5-8]
// "slow" makes the processor four times slower, "tablet" is a big sideways screen, "offline" pulls the plug once it has loaded, "party" passes
// the phone between two players instead, "5-8" plays only those levels.
// Needs Playwright.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { pretend } from './head.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url).pathname, out = process.argv[2] || '/tmp/squint', [slow, tablet, offline, party] = ['slow', 'tablet', 'offline', 'party'].map(w => process.argv.includes(w)), [first, final] = (process.argv.find(a => /^\d+-\d+$/.test(a)) || '1-12').split('-').map(Number);
mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/json' };
const server = createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; try { const b = readFileSync(join(root, f)); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(k => server.listen(0, k));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const c = await b.newContext({ viewport: tablet ? { width: 1280, height: 768 } : { width: 390, height: 844 }, deviceScaleFactor: 1 }), p = await c.newPage(), wrong = [];
p.on('pageerror', e => wrong.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/XNNPACK|INFO/.test(m.text())) wrong.push(m.text()); });
await p.addInitScript(pretend);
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
const t0 = Date.now(); if (party) { await p.click('#group'); await p.waitForTimeout(300); await shot('party'); await p.click('#many button'); await p.waitForTimeout(500); await shot('pass0'); await p.click('#mine'); } else await p.click('#start'); await p.waitForTimeout(300);
await until(() => __squint.state.screen === 'play'); console.log('     from Start to playing', Date.now() - t0, 'ms');
// From where the scene wants the eyes to be, to centimetres. The player's right is the picture's left. Nobody leans without tilting a little.
const cm = v => v / 35 / 1.3 * 40, REST = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, on: true, nod: 0, shake: 0 };
const lean = r => ({ ...REST, x: -cm(r.x), y: cm(r.y), z: 40 * (1 - r.z / 35), roll: cm(r.x) * 2 });
let s;
// Each level knows how it can be beaten, and the head does that: nodding and shaking from the neck, and really turning away.
async function beat(n, over) {
  await p.waitForTimeout(3600); await shot(`${n + 1}a${over}`); const began = Date.now(), off = { x: 0, y: 0, z: 0 }; let half = false;
  while (true) {
    s = await st(); if (s.n !== n || s.done || s.screen !== 'play') break;
    if (Date.now() - began > 70000) { check(false, `level ${n + 1} can be beaten`); break; }
    const r = s.robot;
    // A small nod or shake has to be enough. Leaning, people correct themselves by what they see, and so does this.
    if (n === 3) await face({ ...REST, nod: r.y ? 6 : 0, shake: r.x ? 8 : 0 });
    else if (r.away) await face({ ...REST, yaw: 65 });
    else { for (const k of ['x', 'y', 'z']) off[k] = Math.max(-8, Math.min(8, off[k] + (r[k] - s.eye[k]) * 0.06)); await face(lean({ x: r.x + off.x, y: r.y + off.y, z: r.z + off.z })); }
    if (!half && s.heat > 0.6) { half = true; await shot(`${n + 1}b${over}`); }
    await p.waitForTimeout(50);
  }
  if (wrong.length) return;
  await p.waitForTimeout(500); await shot(`${n + 1}c${over}`); check(true, `level ${n + 1} beaten in ${((Date.now() - began) / 1000).toFixed(1)} s`); await face(REST);
}
if (party) {
  for (let turn = 0; turn < 6 && !wrong.length; turn++) {
    if (turn) { await p.waitForTimeout(700); await shot(`pass${turn}`); console.log('    ', await p.innerText('#whose'), '|', await p.innerText('#news')); await p.click('#mine'); await until(() => __squint.state.screen === 'play'); }
    if (turn === 5) { console.log('     nobody moves on the last turn'); await until(() => __squint.state.screen === 'end', 90000); break; }
    await beat((await st()).n, '-turn' + turn); if (!wrong.length) await until(() => __squint.state.screen !== 'play', 15000);
    await face({ ...REST, x: turn % 2 ? 0 : 3, z: turn % 2 ? 0 : -6 });
  }
  if (!wrong.length) { await p.waitForTimeout(400); await shot('end'); console.log('    ', await p.innerText('#over'), await p.evaluate(() => JSON.stringify(__squint.party.players.map(q => [q.name, Math.round(q.travel), q.faces.length])))); check(await p.evaluate(() => __off()), 'the camera is off at the end'); await p.click('#again'); check(await p.isVisible('#pass'), 'and another go starts'); }
  console.log(wrong.length ? wrong : 'all well'); await b.close(); server.close(); process.exit(wrong.length ? 1 : 0);
}
if (first === 1) {
  const pose = async (f, ms = 1500) => { await face({ ...REST, ...f }); await p.waitForTimeout(ms); return p.evaluate(() => ({ eye: { ...__squint.eye }, away: __squint.away(), turn: __squint.head.turn })); };
  s = await pose({}); check(Math.hypot(s.eye.x, s.eye.y) < 1.2 && Math.abs(s.eye.z - 35) < 2, `straight on reads as the middle (${s.eye.x.toFixed(2)}, ${s.eye.y.toFixed(2)}, ${s.eye.z.toFixed(1)})`);
  s = await pose({ x: cm(4) }); check(Math.abs(s.eye.x + 4) < 1.2, `moving left goes left (${s.eye.x.toFixed(2)}, wanted about -4)`);
  s = await pose({ yaw: 35 }); check(Math.abs(s.eye.z - 35) < 4, `turning the head isn't moving back (${s.eye.z.toFixed(1)}, wanted about 35)`); check(s.away, `35 degrees round is looking away (${s.turn.toFixed(2)})`);
  s = await pose({ yaw: 12 }); check(!s.away, `a glance isn't (${s.turn.toFixed(2)})`);
  s = await pose({ roll: 28 }); check(!s.away, `nor is tilting the head (${s.turn.toFixed(2)})`);
  await pose({}, 800); await face({ on: false }); await p.waitForTimeout(1600); check(await p.isVisible('#note'), 'says so when the face is lost'); await face(REST); await p.waitForTimeout(1200); check(!await p.isVisible('#note'), 'and finds it again');
}
for (let n = first - 1; n < final && !wrong.length; n++) {
  await face(REST); await p.waitForFunction(n => __squint.state.n === n && !__squint.state.done, n, { timeout: 20000 }); await beat(n, '');
}
s = await st(); console.log('     tracker', s.ms.toFixed(1), 'ms a picture, sharpness', s.scale, 'dignity', s.dignity);
if (final === 12 && !wrong.length) {
  await until(() => __squint.state.screen === 'end'); await p.waitForTimeout(400); await shot('end'); console.log('    ', (await p.textContent('#facts')));
  await p.evaluate(() => document.getElementById('paper').toDataURL()).then(async d => (await import('node:fs')).writeFileSync(`${out}/certificate.png`, Buffer.from(d.split(',')[1], 'base64')));
  check(s.faces === final - first + 1, 'a face for every level'); check(await p.evaluate(() => __off()), 'the camera is off at the end');
}
console.log(wrong.length ? wrong : 'all well'); await b.close(); server.close(); process.exit(wrong.length ? 1 : 0);
