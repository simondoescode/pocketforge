// How the app feels in the hand: back, coming back to a note, the buttons, and a phone on its side.
// Run with: npm install && npm run e2e:hand   (set SHOTS to a folder to keep screenshots)
import { createRequire } from 'module';
import { fileURLToPath } from 'url'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.SHOTS || os.tmpdir();
const web = spawn('python3', ['-m', 'http.server', '8147', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const B = 'http://localhost:8147/apps/pocket-notes/'; let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch();
async function start(width = 390, height = 844, touch = true) {
  const c = await br.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }); c.setDefaultTimeout(8000); const p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERROR', e.message); });
  await p.addInitScript(() => { try { localStorage['pocket-notes-here'] = '1'; } catch {} }); await p.goto(B); await p.waitForSelector('#add:not([disabled])');
  await p.evaluate(async () => { const at = Date.now(); await pfDb.within('notes', 'readwrite', s => { s.put({ id: 'long', text: '# Long one\n\n' + Array.from({ length: 80 }, (_, i) => 'Line ' + i + ' #tag').join('\n\n'), created: at, updated: at, rev: 1 }); s.put({ id: 'milk', text: 'Milk', created: at, updated: at - 1, rev: 1 }); }); });
  await p.reload(); await p.waitForSelector('#list [data-id=long]'); await wait(150); return p;
}
const shot = (p, n) => p.screenshot({ path: path.join(OUT, `hand-${n}.png`) }), back = p => p.evaluate(() => { if (!pfBack.deep()) return 'leaves'; pfBack.go(); return 'stays'; });
const small = p => p.evaluate(() => [...document.querySelectorAll('#page header button, #tools button, #extra button')].filter(b => b.offsetParent).filter(b => { const r = b.getBoundingClientRect(); return r.width < 36 || r.left < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight; }).map(b => b.id || b.dataset.tool));

const TESTS = {
  async 'back'() {
    const p = await start(); await p.fill('#find', 'line'); ok('search narrows', await p.locator('#list button').count() === 1); await p.locator('#list button').first().tap(); ok('back closes the note', await back(p) === 'stays' && await p.inputValue('#find') === 'line' && await p.locator('#list').isVisible());
    ok('then clears the search', await back(p) === 'stays' && await p.inputValue('#find') === '' && await p.locator('#list button').count() === 2); await p.locator('#chips button', { hasText: '#tag' }).tap(); ok('and a filter', await back(p) === 'stays' && await p.locator('#list button').count() === 2); await wait(1100); ok('and then leaves', await back(p) === 'leaves');
  },
  async 'place'() {
    const p = await start(); await p.locator('[data-id=long]').tap(); await p.evaluate(() => { document.querySelector('#text').scrollTop = 900; }); await p.reload(); await p.waitForSelector('body.reading'); await wait(700); const at = await p.evaluate(() => document.querySelector('#text').scrollTop); ok('comes back to the same place', Math.abs(at - 900) < 3, at);
    await p.locator('#back').tap(); await p.reload(); await p.waitForSelector('#list button'); await wait(300); ok('a closed note stays closed', !await p.evaluate(() => document.body.classList.contains('reading')));
    await p.locator('[data-id=long]').tap(); await p.goto('about:blank'); const q = await p.context().newPage(); await q.goto(B + 'manifest.webmanifest'); await q.evaluate(() => { const k = 'pocket-notes-place', v = JSON.parse(localStorage[k]); v.when -= 2 * 36e5; localStorage[k] = JSON.stringify(v); }); await q.goto(B); await q.waitForSelector('#list button'); await wait(300); ok('not after two hours', !await q.evaluate(() => document.body.classList.contains('reading')));
  },
  async 'buttons'() {
    const p = await start(); await p.locator('[data-id=milk]').tap(); await wait(150); ok('seven and Aa', await p.locator('#tools button:visible').count() === 8, await p.locator('#tools button:visible').count()); ok('all in reach', !(await small(p)).length, await small(p)); await shot(p, 'tools');
    await p.locator('#aa').tap(); ok('Aa shows the rest', await p.locator('#extra button:visible').count() === 11 && !(await small(p)).length, await small(p)); await shot(p, 'aa'); await p.locator('.ProseMirror').tap(); await p.locator('[data-tool=h1]').tap(); ok('and they work', await p.locator('.ProseMirror h1').count() === 1); await p.locator('#back').tap(); await p.locator('[data-id=long]').tap(); ok('Aa closes with the note', await p.locator('#extra').isHidden());
    await p.setViewportSize({ width: 360, height: 640 }); await wait(100); ok('fits a small phone', !(await small(p)).length, await small(p));
  },
  async 'menu'() { const p = await start(); await p.locator('#more').tap(); ok('a short menu', await p.locator('#menu button').count() === 6, await p.locator('#menu button').count()); await shot(p, 'menu'); await p.locator('#menu button', { hasText: 'Settings' }).tap(); await shot(p, 'settings'); await p.locator('#menu button', { hasText: 'YouTube previews: on' }).tap(); ok('settings stay open', await p.locator('#menu button', { hasText: 'YouTube previews: off' }).isVisible()); },
  async 'sideways'() {
    const p = await start(844, 390); await shot(p, 'side-list'); await p.locator('[data-id=long]').tap(); await wait(150); ok('one bar of buttons', !(await small(p)).length && await p.locator('#side').isHidden(), await small(p)); await shot(p, 'side');
    // The keyboard leaves about 170 pixels.
    await p.evaluate(() => { document.body.style.height = '170px'; }); const h = await p.evaluate(() => document.querySelector('#text').clientHeight); ok('room to write above the keyboard', h >= 105, h); await p.evaluate(() => { document.body.style.height = ''; }); await p.locator('#aa').tap(); ok('Aa works there too', await p.locator('#extra button:visible').count() === 11 && !(await small(p)).length, await small(p)); await shot(p, 'side-aa');
    await p.setViewportSize({ width: 640, height: 360 }); await wait(100); ok('and on a small phone', !(await small(p)).length, await small(p)); await shot(p, 'side-small'); await p.setViewportSize({ width: 390, height: 844 }); await wait(100); ok('turns back', await p.evaluate(() => document.querySelector('#tools').parentElement.id) === 'page');
  },
  async 'a thousand notes'() {
    const p = await start(); await p.evaluate(() => pfDb.within('notes', 'readwrite', s => { for (let i = 0; i < 1000; i++) s.put({ id: 'n' + i, text: `Note ${i}\n\n${i % 2 ? '#odd' : '#even'}`, created: 1, updated: 1e12 - i * 1e6, rev: 1 }); })); await p.reload(); await p.waitForSelector('#list [data-id=n0]');
    const rows = () => p.locator('#list li').count(), order = () => p.evaluate(() => [...document.querySelectorAll('#list button')].slice(0, 3).map(b => b.dataset.id).join()); ok('makes only the first rows', await rows() < 100, await rows()); ok('chips count them all', /#odd 500/.test((await p.textContent('#chips')).replace(/\s+/g, ' ')), await p.textContent('#chips'));
    await p.evaluate(async () => { const l = document.querySelector('#list'); while (!l.querySelector('[data-id=n999]')) { l.scrollTop = l.scrollHeight; await new Promise(r => setTimeout(r, 20)); } }); ok('scrolling reaches the last one', await rows() === 1002, await rows());
    await p.evaluate(() => { document.querySelector('[data-id=n500]').scrollIntoView(); }); const at = await p.evaluate(() => document.querySelector('#list').scrollTop); await p.locator('[data-id=n502]').tap(); await p.locator('#back').tap(); await wait(100); ok('back keeps the place in the list', Math.abs(await p.evaluate(() => document.querySelector('#list').scrollTop) - at) < 80, at);
    await p.locator('[data-id=n502]').tap(); await p.locator('.ProseMirror').click({ position: { x: 5, y: 8 } }); await p.keyboard.press('Home'); await p.keyboard.type('Fresh '); await wait(200); await p.locator('#back').tap(); await wait(100); ok('an edited note is redrawn and moves up', (await p.textContent('[data-id=n502]')).startsWith('Fresh Note 502') && (await order()).includes('n502'), await order());
    await p.locator('[data-id=n700]').tap(); await p.locator('#pin').tap(); await p.locator('#back').tap(); await wait(100); ok('a pinned one goes first', (await order()).startsWith('n700'), await order()); await p.fill('#find', 'note 99'); await wait(100); ok('search looks through them all', await rows() === 19, await rows()); await p.fill('#find', ''); await wait(100); ok('and starts from the top again', await rows() < 100 && await p.evaluate(() => document.querySelector('#list').scrollTop) === 0);
  },
  async 'wide'() { const p = await start(1200, 800, false); await p.locator('[data-id=long]').click(); await wait(150); ok('every button on a computer', await p.locator('#tools button:visible').count() === 18 && await p.locator('#side').isVisible() && !(await small(p)).length, await small(p)); await shot(p, 'wide'); },
  async 'update'() { const p = await start(); await p.evaluate(() => { const b = document.createElement('button'); b.id = 'pf-update'; b.textContent = 'New version ready · Reload'; b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom));z-index:99999;border:0;border-radius:999px;padding:11px 18px;font:600 15px system-ui,sans-serif;background:#1d5fd1;color:#fff'; document.body.append(b); }); const [a, b] = [await p.locator('#pf-update').boundingBox(), await p.locator('#add').boundingBox()]; ok('the update button is clear of New note', a.y + a.height <= b.y && a.x >= 0 && a.x + a.width <= 390, [a, b]); await shot(p, 'update'); }
};
await Promise.all(Object.entries(TESTS).map(async ([k, f]) => { try { await f(); } catch (e) { bad++; console.log('STOPPED', k, e.message.slice(0, 300), e.stack.split('\n').find(x => x.includes('hand.e2e'))); } }));
console.log(bad ? bad + ' failed' : 'ALL PASSED'); await br.close(); web.kill(); process.exit(bad ? 1 : 0);
