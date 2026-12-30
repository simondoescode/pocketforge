// Makes the icons and the hub's featured picture.   node art.mjs, then the pictures are in /tmp/glitter-art as PNGs to shrink.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch (e) { pw = createRequire('/opt/')('playwright'); }
const root = new URL('../../', import.meta.url).pathname, out = '/tmp/glitter-art'; mkdirSync(out, { recursive: true });
const s = createServer((q, r) => { try { const b = readFileSync(root + q.url); r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : q.url.endsWith('.css') ? 'text/css' : 'text/html'); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } }); await new Promise(k => s.listen(0, k));
const br = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const shot = async (name, width, height, deviceScaleFactor, f) => { const p = await (await br.newContext({ viewport: { width, height }, deviceScaleFactor })).newPage(); await p.goto(`http://localhost:${s.address().port}/sources/glitter-jars/art.html`); await p.waitForFunction(() => window.show); await f(p); await p.screenshot({ path: `${out}/${name}.png` }); };
await Promise.all([
  shot('icon', 170, 170, 3.012, async p => { await p.evaluate(() => show('radial-gradient(circle at 50% 38%,#c9a4ff,#7D22FF 78%)', '4cdba', { y: 4, h: 172 + 34 }, [0])); await p.waitForTimeout(700); }),
  shot('art', 480, 300, 2.6667, async p => { await p.evaluate(() => show('linear-gradient(#262250,#4a2f66 60%,#6d3d68)', '4ajbf,4aabb,5ccc,5hBegg,4ddgc,4eecc,4ff', { y: 42, h: 252 })); await p.evaluate(() => night([[60, 40, 22], [205, 26, 14], [420, 60, 26], [118, 180, 18], [262, 150, 20], [395, 210, 16], [330, 40, 12], [30, 150, 14]])); await p.waitForTimeout(500); await p.evaluate(() => pourAt([5, 2, 2])); await p.waitForFunction(() => loose() > 25); })
]);
await br.close(); s.close();
