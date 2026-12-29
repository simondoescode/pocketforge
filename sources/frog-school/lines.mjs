// Writes every sentence the games can say to lines.json: node lines.mjs > lines.json
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const s = await serve(), b = await chromium.launch(), p = await b.newPage(); await p.goto(s.url + '?debug'); await p.waitForFunction('window.__s');
console.log(JSON.stringify(await p.evaluate('__s.allLines()'), null, 1)); await b.close(); s.close();
