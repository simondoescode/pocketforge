// Plays Squint with a finger, and tries the pause screen, a refused camera and the back rule. node finger.mjs [folder]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url).pathname, out = process.argv[2] || '/tmp/squint-finger'; mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/json' };
const server = createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; try { const b = readFileSync(join(root, f)); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(k => server.listen(0, k));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true })).newPage(), wrong = [];
p.on('pageerror', e => wrong.push(String(e)));
const check = (ok, what) => { console.log(ok ? '  ok ' : 'WRONG', what); if (!ok) wrong.push(what); };
const until = f => p.waitForFunction(f, null, { timeout: 30000, polling: 100 }), shot = n => p.screenshot({ path: `${out}/${n}.png` }), st = () => p.evaluate(() => ({ ...__squint.state }));
// Drag from the middle to where the eye should be.
const drag = async (x, y) => { await p.mouse.move(180, 320); await p.mouse.down(); await p.mouse.move(180 + x / 18 * 360, 320 - y / 22 * 640, { steps: 12 }); await p.mouse.up(); };
await p.goto(`http://localhost:${server.address().port}/apps/squint/?debug`);
for (const [i, o] of (await p.evaluate(() => __squint.LEVELS.map(l => l.make().spot))).entries()) check(Math.hypot(o.x, o.y) / 1.3 / 35 < Math.tan(10 * Math.PI / 180) && o.z < 35 * 1.4, `level ${i + 1} is within easy reach`);
await p.click('#start'); await until(() => !document.getElementById('why').hidden); await shot('refused'); check((await st()).screen === 'home', 'no camera: says why and stays on the first screen');
await p.click('#touch'); await until(() => __squint.state.line); check((await st()).screen === 'play', 'finger play starts');
await p.evaluate(() => pfBack.go()); check((await st()).screen === 'paused', 'back pauses'); await shot('paused');
await p.click('#carry'); await p.waitForTimeout(1200);
await drag(5.6, 2.6); await until(() => __squint.state.n === 1 && __squint.state.line); check(true, 'key');
await p.waitForTimeout(800); await drag(0, -6); await until(() => __squint.state.n === 2 && __squint.state.line); check(true, 'octagon');
await p.waitForTimeout(800); await p.fill('#dist', '48'); await shot('distance'); await until(() => __squint.state.screen === 'end'); check(true, 'triangle, with the slider'); await shot('end');
await p.click('#homeward'); check((await st()).screen === 'home', 'back to the start');
console.log(wrong.length ? wrong : 'all well'); await b.close(); server.close(); process.exit(wrong.length ? 1 : 0);
