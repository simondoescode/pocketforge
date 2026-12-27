// Titles, sharing, searching with marks and slips, and the first screen.
// Run with: npm install && npm run e2e:shine
import { createRequire } from 'module';
import { fileURLToPath } from 'url'; import path from 'path'; import { spawn } from 'child_process';
import { slips, hitsIn, asText } from '../../apps/pocket-notes/md.js';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url));
const web = spawn('python3', ['-m', 'http.server', '8148', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const B = 'http://localhost:8148/apps/pocket-notes/'; let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
ok('counts slips', [slips('cosat', 'coast', 1), slips('shoping', 'shopping', 1), slips('tomto', 'tomatoes', 1), slips('milk', 'garden', 1) > 1].join() === '1,1,1,true'); ok('finds words with accents', JSON.stringify(hitsIn('Le Café, cafe', ['cafe'])) === '[[3,7],[9,13]]', hitsIn('Le Café, cafe', ['cafe']));
const words = asText('# Trip\n\nSee **Whitby** [here](https://a.com)\n\n- [ ] Pack\n- [x] Book\n\n2. two\n3. three\n\n![Sea](pn:ab1)'); ok('plain words', words === 'Trip\n\nSee Whitby here (https://a.com)\n\n☐ Pack\n☑ Book\n\n2. two\n3. three\n\nSea', words);
const br = await chromium.launch();
async function start(notes = []) {
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] }); c.setDefaultTimeout(8000); const p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERROR', e.message); });
  await p.addInitScript(() => { navigator.share = async d => { window.shared = d; }; }); await p.goto(B); await p.waitForSelector('#add:not([disabled])');
  if (notes.length) { await p.evaluate(ns => pfDb.within('notes', 'readwrite', s => { ns.forEach((text, i) => s.put({ id: 'n' + i, text, created: 1, updated: 1e12 - i, rev: 1, pinned: false })); }), notes); await p.reload(); await p.waitForSelector('#list [data-id]'); } await wait(150); return p;
}
const saved = p => p.evaluate(async () => (await pfDb.within('notes', 'readonly', s => s.getAll())).map(n => n.text)), note = async (p, t) => { await p.locator('#do').tap(); await p.locator('#menu button', { hasText: t }).first().tap(); await wait(200); };

const TESTS = {
  async 'first screen'() {
    const p = await start(); ok('four ways to start', await p.locator('#welcome button').count() === 4); await p.locator('#welcome button', { hasText: 'Checklist' }).tap(); await p.keyboard.type('Milk'); await p.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved'); await wait(200); ok('checklist in one tap', (await saved(p)).join() === '- [ ] Milk', await saved(p)); await p.locator('#back').tap(); ok('gone once there is a note', await p.locator('#welcome').count() === 0);
    const q = await start(); const [ch] = await Promise.all([q.waitForEvent('filechooser'), q.locator('#welcome button', { hasText: 'Scan' }).tap()]); ok('scan opens the camera', !!ch); const r = await start(); await r.locator('#welcome button', { hasText: /^Note/ }).tap(); ok('note is ready to type', await r.evaluate(() => document.activeElement.classList.contains('ProseMirror')));
  },
  async 'title'() {
    const p = await start(); await p.locator('#add').tap(); await p.keyboard.type('Shopping'); ok('the first line is a title', await p.locator('.ProseMirror .title').textContent() === 'Shopping'); await p.keyboard.press('Shift+Enter'); await p.keyboard.type('milk'); ok('only the first line', await p.locator('.ProseMirror .title').textContent() === 'Shopping'); await wait(150); ok('stored as plain text', (await saved(p)).join() === 'Shopping\nmilk', await saved(p));
    const q = await start(['A long line that is really a paragraph and goes on and on until it is well past what a title would be.\n\nB']); await q.locator('[data-id=n0]').tap(); ok('a long one is not a title', await q.locator('.ProseMirror .title').count() === 0);
  },
  async 'search'() {
    const p = await start(['Trip\n\n' + 'Filler line here\n\n'.repeat(60) + 'Whitby café by the harbour, and Whitby again', 'Dinner\n\nTomato soup']); await p.fill('#find', 'whitby'); await wait(100); ok('the list shows the words around it', /Whitby café/.test(await p.textContent('#list')) && await p.locator('#list mark').count() >= 1, await p.textContent('#list'));
    await p.locator('[data-id=n0]').tap(); await wait(300); ok('jumps to it', await p.textContent('#finder span') === '1 of 2 found' && await p.locator('.hit.now').evaluate(e => { const r = e.getBoundingClientRect(); return r.top > 100 && r.bottom < innerHeight; }), await p.evaluate(() => [document.querySelector('#finder span').textContent, document.querySelector('.hit.now')?.getBoundingClientRect().top, document.querySelector('#text').scrollTop, document.querySelector('#text').scrollHeight, document.querySelectorAll('.hit').length])); await p.locator('#findDown').tap(); ok('and to the next', await p.textContent('#finder span') === '2 of 2 found'); await p.locator('#findOff').tap(); ok('marks can be turned off', await p.locator('.hit').count() === 0 && await p.locator('#finder').isHidden()); ok('marking changes nothing', !(await saved(p)).some(t => /mark|==/.test(t))); await p.locator('#back').tap();
    await p.fill('#find', 'cafe'); await wait(100); ok('accents do not matter', await p.locator('#list [data-id]').count() === 1); await p.fill('#find', 'tomatoe suop'); await wait(100); ok('forgives slips', await p.locator('#list [data-id=n1]').count() === 1 && /Nothing matches exactly/.test(await p.textContent('#near')), await p.textContent('#list')); await p.fill('#find', 'zebra'); await wait(100); ok('but not everything', /No notes match/.test(await p.textContent('#list')) && await p.locator('#near').isHidden());
  },
  async 'share and copy'() {
    const p = await start(['Trip\n\n- [ ] Pack']); await p.locator('[data-id=n0]').tap(); await note(p, 'Copy the words'); ok('copies plain words', await p.evaluate(() => navigator.clipboard.readText()) === 'Trip\n\n☐ Pack'); await note(p, 'Share'); const s = await p.evaluate(() => window.shared); ok('shares them', s?.title === 'Trip' && s.text === 'Trip\n\n☐ Pack', s);
    await note(p, 'Duplicate'); ok('duplicates', (await saved(p)).sort().join('|') === 'Trip\n\n- [ ] Pack|Trip (copy)\n\n- [ ] Pack', await saved(p)); await p.keyboard.type('X'); await wait(150); ok('the copy is its own note', (await saved(p)).includes('Trip\n\n- [ ] Pack'));
  }
};
await Promise.all(Object.entries(TESTS).map(async ([k, f]) => { try { await f(); } catch (e) { bad++; console.log('STOPPED', k, e.message.slice(0, 300), e.stack.split('\n').find(x => x.includes('shine.e2e'))); } }));
console.log(bad ? bad + ' failed' : 'ALL PASSED'); await br.close(); web.kill(); process.exit(bad ? 1 : 0);
