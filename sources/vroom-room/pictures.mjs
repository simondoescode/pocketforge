// Takes the picture of each track for the track list: the robot drives there, and the camera moves in on the car.
//   node pictures.mjs            all of them, into ../../apps/vroom-room/pics/tracks
//   node pictures.mjs l4,b18     only these. A share such as 1/4 takes a quarter, so that four can run side by side.
// Needs Playwright with a browser.
import { createServer } from 'node:http'; import { readFile, mkdirSync, writeFileSync } from 'node:fs'; import { extname, join } from 'node:path'; import { createRequire } from 'node:module';
import { TRACKS } from '../../apps/vroom-room/levels.js';
const { chromium } = createRequire(import.meta.url)('playwright');
// Where along the track, how far the camera moves in (0 to 1), and 1 to wait until the car is high up in a loop.
const MOMENTS = {
  l0: [275, 0.22], l1: [68, 0.12, 1], l2: [252, 0.4], l3: [42, 0.4], l4: [320, 0.12, 1], l5: [28, 0.12, 1], l6: [91, 0.22], l7: [296, 0.4],
  l8: [315, 0.4], l9: [52, 0.22], l10: [77, 0.4], l11: [303, 0.4], l12: [406, 0.22], l13: [363, 0.4], l14: [196, 0.4], l15: [374, 0.4],
  l16: [43, 0.4], l17: [277, 0.4], n0: [214, 0.4], n1: [370, 0.4], n2: [390, 0], n3: [389, 0.22], n4: [481, 0.22], n5: [115, 0.22], n6: [363, 0],
  n7: [475, 0.4], n8: [401, 0.4], n9: [443, 0.4], n10: [162, 0.4], n11: [89, 0.1, 1], b0: [250, 0.12, 1], b1: [229, 0.4], b2: [77, 0.1, 1],
  b3: [393, 0], b4: [48, 0.4], b5: [408, 0.4], b6: [69, 0.4], b7: [455, 0.4], b8: [340, 0.1, 1], b9: [561, 0.4], b10: [393, 0.4],
  b11: [409, 0.12, 1], b12: [122, 0.4], b13: [415, 0], b14: [26, 0.12, 1], b15: [256, 0.4], b16: [265, 0.4], b17: [568, 0.4], b18: [699, 0.1],
  b19: [563, 0.22], b20: [657, 0.4], b21: [285, 0.4], b22: [148, 0.4], b23: [298, 0], b24: [761, 0.3],
};
const root = new URL('../../apps/vroom-room/', import.meta.url).pathname, out = join(root, 'pics/tracks'), arg = process.argv[2] || '1/1', [part, parts] = arg.includes('/') ? arg.split('/').map(Number) : [1, 1], only = arg.includes('/') ? null : arg.split(',');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' }; mkdirSync(out, { recursive: true });
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(d || ''); }); }).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', e => console.error(e.message));
await page.goto(`http://localhost:${server.address().port}/?debug`); await page.waitForFunction(() => window.__v);
await page.evaluate(() => { const V = window.__v; V.stop(); V.setLevel(2); for (const k of ['l', 'n', 'b']) for (let i = 0; i < 25; i++) { V.save.stars[k + i] = 3; V.save.keys[k + i] = 1; } });
for (let i = 0; i < TRACKS.length; i++) {
  const id = TRACKS[i].id; if (only ? !only.includes(id) : i % parts !== part - 1) continue;
  const data = await page.evaluate(async ({ id, i, at, near, up }) => {
    const V = window.__v, draw = V.post.render, { CARS } = await import('./cars.js'), { pilot } = await import('./robot.js'), H = 1 / 60; V.save.car = CARS[(i * 5 + 3) % CARS.length].id; V.post.render = () => {}; V.start('big', id); for (let k = 0; k < 200 && V.s.counting > 0; k++) V.frame(1 / 30);
    let c = null, robot = null, data = '';
    for (let k = 0; k < 60 * 110 && !data && V.s.screen === 'play'; k++) {
      if (V.s.sim !== c) { c = V.s.sim; robot = pilot(c, { step: H }); } if (!c.crashed) Object.assign(V.input, { gas: false, brake: false, back: false, fwd: false }, robot());
      if (!c.crashed && Math.abs(c.x - at) < 5 && c.x > at - 0.4 - (up ? 4 : 0) && (!up || c.loop !== undefined && c.y > V.s.track.loops[c.loop].cy)) {
        const cam = V.camera; V.post.render = (...a) => { cam.position.lerp({ x: c.x, y: c.y + 0.6, z: c.z }, near); cam.updateMatrixWorld(); draw.apply(V.post, a); };
        V.frame(H); const s = document.createElement('canvas'); s.width = 336; s.height = 189; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(V.renderer.domElement, 0, 0, 336, 189); data = s.toDataURL('image/webp', 0.74);
      } else V.frame(H);
    }
    V.post.render = draw; return data;
  }, { id, i, at: MOMENTS[id][0], near: MOMENTS[id][1], up: MOMENTS[id][2] });
  if (data) writeFileSync(join(out, id + '.webp'), Buffer.from(data.split(',')[1], 'base64')); else console.error('no picture of', id);
}
await browser.close(); server.close();
