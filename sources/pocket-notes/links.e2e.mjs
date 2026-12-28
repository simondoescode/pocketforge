// Links that open straight to a place in the app, and the address that follows what is on the screen.
// Run with: npm install && npm run e2e:links
import { createRequire } from 'module';
import { fileURLToPath } from 'url'; import path from 'path'; import { spawn } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url));
const web = spawn('python3', ['-m', 'http.server', '8149', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const B = 'http://localhost:8149/apps/pocket-notes/'; let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch();
async function start() {
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] }); c.setDefaultTimeout(8000); const p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERROR', e.message); });
  await p.goto(B); await p.waitForSelector('#add:not([disabled])');
  await p.evaluate(() => pfDb.within('notes', 'readwrite', s => { const n = (id, text, more) => s.put({ id, text, created: 1, updated: 1, rev: 1, ...more }); n('trip', 'Trip\n\nWhitby #holiday'); n('todo', 'Jobs\n\n- [ ] Paint #home', { colour: 'red' }); n('old', 'Old one #home', { archived: 5 }); n('gone', 'Binned', { deleted: Date.now() }); })); return p;
}
const open = async (p, hash) => { await p.goto('about:blank'); await p.goto(B + hash); await p.waitForSelector('#add:not([disabled]), body.reading, #where:not(.unseen)', { state: 'attached' }); await wait(400); };
const at = p => p.evaluate(() => location.hash), ids = p => p.evaluate(() => [...document.querySelectorAll('#list [data-id]')].map(b => b.dataset.id).sort().join()), reading = p => p.evaluate(() => (document.body.classList.contains('reading') ? document.querySelector('.ProseMirror').innerText.split('\n')[0] : ''));
const back = p => p.evaluate(() => { if (!pfBack.deep()) return 'leaves'; pfBack.go(); return 'stays'; });

const TESTS = {
  async 'opens where it says'() {
    const p = await start();
    await open(p, '#/note/trip'); ok('a note', await reading(p) === 'Trip' && await at(p) === '#/note/trip', [await reading(p), await at(p)]); ok('back goes to the list', await back(p) === 'stays' && await reading(p) === '' && await at(p) === '#/', await at(p));
    await open(p, '#/archive'); ok('the archive', await ids(p) === 'old' && await p.textContent('#where') === 'Archive'); await open(p, '#/bin'); ok('the bin', await ids(p) === 'gone'); await open(p, '#/tag/home'); ok('a tag', await ids(p) === 'todo' && await at(p) === '#/tag/home', [await ids(p), await at(p)]);
    await open(p, '#/?find=whitby'); ok('a search', await ids(p) === 'trip' && await p.inputValue('#find') === 'whitby' && await at(p) === '#/?find=whitby', await at(p)); await open(p, '#/?show=todo,colour:red'); ok('filters', await ids(p) === 'todo' && await p.locator('#chips [aria-pressed=true]').count() === 2 && await at(p) === '#/?show=todo,colour:red', await at(p));
    await open(p, '#/settings'); ok('settings', /YouTube previews/.test(await p.textContent('#menu')) && await at(p) === '#/settings'); ok('back closes them', await back(p) === 'stays' && await at(p) === '#/', await at(p)); await open(p, '#/backups'); ok('backups', /Save a backup file/.test(await p.textContent('#menu'))); await open(p, '#/tags'); ok('tags', /#holiday/.test(await p.textContent('#menu'))); await open(p, '#/connect'); ok('connect a laptop', await p.locator('#scan').isVisible());
    await open(p, '#/new/list'); ok('a new checklist', await p.locator('.ProseMirror input').count() === 1); await open(p, '#/note/nothere'); ok('says when a note is not here', /isn’t on this device/.test(await p.textContent('#toast')) && await at(p) === '#/', await at(p)); await open(p, '#/rubbish/%E0%A4%A'); ok('rubbish opens the list', await at(p) === '#/' && /todo,trip$/.test(await ids(p)), [await at(p), await ids(p)]);
  },
  async 'follows the screen'() {
    const p = await start(); await open(p, ''); const n = await p.evaluate(() => history.length); await p.locator('[data-id=trip]').tap(); ok('a note', await at(p) === '#/note/trip', await at(p)); await p.locator('#do').tap(); await p.locator('#menu button', { hasText: 'Copy link to this note' }).tap(); await wait(100); ok('its link can be copied', await p.evaluate(() => navigator.clipboard.readText()) === B + '#/note/trip'); await p.locator('#back').tap(); await wait(400); ok('back to the list', await at(p) === '#/', await at(p)); await p.reload(); await p.waitForSelector('#list [data-id]'); await wait(300); ok('stays closed', await reading(p) === '');
    await p.locator('#chips button', { hasText: '#holiday' }).tap(); ok('a tag', await at(p) === '#/tag/holiday', await at(p)); await p.fill('#find', 'whit'); await wait(600); ok('a search', await at(p) === '#/?find=whit&show=tag:holiday', await at(p)); await p.locator('#more').tap(); await p.locator('#menu button', { hasText: 'Copy link to this list' }).tap(); await wait(100); ok('the list has a link too', await p.evaluate(() => navigator.clipboard.readText()) === B + '#/?find=whit&show=tag:holiday');
    await p.locator('#add').tap(); ok('an empty note', await at(p) === '#/new', await at(p)); await p.keyboard.type('Hello'); await wait(150); ok('gets its own once it has words', /^#\/note\/\w+$/.test(await at(p)), await at(p)); await p.reload(); await p.waitForSelector('body.reading'); await wait(200); ok('and reloads there', await reading(p) === 'Hello');
  },
  async 'links between notes'() {
    const p = await start(); await open(p, '#/note/todo'); await p.evaluate(b => navigator.clipboard.writeText(b + '#/note/trip'), B); await p.locator('.ProseMirror').click(); await p.keyboard.press('Control+End'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.keyboard.press('Control+V'); await wait(300); ok('a pasted link shows the note’s name', /Trip/.test(await p.locator('.lcard').textContent()), await p.locator('.ProseMirror').innerHTML()); await p.locator('.lcard a').tap(); await wait(300); ok('and opens it here', await reading(p) === 'Trip' && p.context().pages().length === 1, await reading(p));
    await p.evaluate(() => { location.hash = '#/archive'; }); await wait(400); ok('a link typed in the address bar', await ids(p) === 'old' && await at(p) === '#/archive', [await ids(p), await at(p)]); await wait(1100); ok('back still works after it', await back(p) === 'stays' && await at(p) === '#/', await at(p));
  }
};
await Promise.all(Object.entries(TESTS).map(async ([k, f]) => { try { await f(); } catch (e) { bad++; console.log('STOPPED', k, e.message.slice(0, 300), e.stack.split('\n').find(x => x.includes('links.e2e'))); } }));
console.log(bad ? bad + ' failed' : 'ALL PASSED'); await br.close(); web.kill(); process.exit(bad ? 1 : 0);
