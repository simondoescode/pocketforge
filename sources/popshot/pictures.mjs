// Takes the pictures the armoury and loading screen use, from the game's own models: parts.webp, guns.webp and loading.webp.
// Serve the repo root (python3 -m http.server 8123), then `node pictures.mjs`. Needs Playwright. Run it again after changing a gun.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), out = new URL('../../apps/popshot/', import.meta.url);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 700 } });
await p.addInitScript(() => { sessionStorage['popshot-age'] = 'yes'; });
p.on('pageerror', e => console.error(e.message)); await p.goto(process.argv[2] || 'http://localhost:8123/apps/popshot/?demo'); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 });
const files = await p.evaluate(() => window.__pop.pictures()); for (const [n, d] of Object.entries(files)) { const q = Buffer.from(d.split(',')[1], 'base64'); writeFileSync(new URL(n, out), q); console.log(n, q.length); } await b.close();
