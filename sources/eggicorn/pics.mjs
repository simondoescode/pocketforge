// Photographs every item from its real model, for the buttons. Run after changing how something looks.
// Needs the game served from the repo root: python3 -m http.server 4173 --bind 127.0.0.1
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire('/')('playwright'), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 400, height: 640 } });
await p.goto('http://127.0.0.1:4173/apps/eggicorn/?debug&art'); await p.waitForFunction('window.__e', null, { timeout: 90000 }); const o = await p.evaluate('__e.pics'); writeFileSync('../../apps/eggicorn/pics.json', JSON.stringify(o)); console.log(Object.keys(o).length, 'pictures', JSON.stringify(o).length, 'bytes'); await b.close();
