// What happens when saving goes wrong: a full device, storage that closes, a broken script, and an older copy of the app still open.
// Run with: npm install && npm run e2e:safety   (set SHOTS to a folder to keep screenshots)
import { createRequire } from 'module';
import { fileURLToPath } from 'url'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.SHOTS || os.tmpdir();
const web = spawn('python3', ['-m', 'http.server', '8144', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const B = 'http://localhost:8144/apps/pocket-notes/'; let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); };
const br = await chromium.launch(), PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'allow' };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function start() { const c = await br.newContext({ ...PHONE, permissions: ['clipboard-read', 'clipboard-write'] }); c.setDefaultTimeout(8000); const p = await c.newPage(); await p.goto(B); await p.waitForSelector('#add:not([disabled])'); return p; }
// Make the notes store refuse, as a full phone does.
const refuse = p => p.evaluate(() => { const o = IDBObjectStore.prototype.put; window.allow = () => { IDBObjectStore.prototype.put = o; }; IDBObjectStore.prototype.put = function (v) { if (this.name === 'notes') throw new DOMException('full', 'QuotaExceededError'); return o.call(this, v); }; });
const label = p => p.textContent('#saved'), disk = p => p.evaluate(async () => (await pfDb.within('notes', 'readonly', s => s.getAll())).map(n => n.text));
const write = async (p, t) => { await p.locator('#add').tap(); await p.keyboard.type(t); await wait(150); };

const TESTS = {
  async 'full device'() {
    const p = await start(); await write(p, 'Before'); ok('says saved when it is', await label(p) === 'Saved' && (await disk(p)).includes('Before'), await label(p));
    await refuse(p); await p.keyboard.type(' after'); await wait(200);
    ok('says it is not saved', await label(p) === 'Not saved yet', await label(p)); ok('says why', /device is full.*spare copy/.test(await p.textContent('#alarm')) && await p.locator('#alarm').isVisible(), await p.textContent('#alarm')); await p.screenshot({ path: path.join(OUT, 'safety-full.png') });
    await wait(5000); ok('keeps saying so', await label(p) === 'Not saved yet' && await p.locator('#alarm').isVisible());
    await p.locator('#alarmCopy').tap(); ok('words can be copied', await p.evaluate(() => navigator.clipboard.readText()) === 'Before after');
    await p.locator('#back').tap(); ok('still warns on the list', await p.locator('#alarm').isVisible()); await p.locator('#list button').first().tap();
    await p.evaluate(() => allow()); await p.locator('#alarmTry').tap(); await wait(400); ok('saves once there is room', await label(p) === 'Saved' && await p.locator('#alarm').isHidden() && (await disk(p)).includes('Before after'), await disk(p));
    ok('spare copy tidied away', await p.evaluate(() => localStorage['pocket-notes-unsaved'] === undefined));
  },
  async 'closed while full'() {
    const p = await start(); await refuse(p); await write(p, 'Precious words'); ok('not on the disk', !(await disk(p)).length); await p.reload(); await p.waitForSelector('#list button', { state: 'attached' }); await wait(500);
    ok('came back after closing', (await p.textContent('#list')).includes('Precious words') && (await disk(p)).includes('Precious words'), await disk(p)); ok('and is saved', await p.locator('#alarm').isHidden() && await p.evaluate(() => localStorage['pocket-notes-unsaved'] === undefined));
  },
  async 'retries alone'() { const p = await start(); await refuse(p); await write(p, 'Patience'); await p.evaluate(() => allow()); await p.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved', null, { timeout: 6000 }); ok('tries again by itself', (await disk(p)).includes('Patience')); },
  async 'nothing works'() {
    const p = await start(); await refuse(p); await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }); await write(p, 'Nowhere'); ok('says to copy the words', /Don’t close the app/.test(await p.textContent('#alarm')), await p.textContent('#alarm'));
    let asked = false; p.on('dialog', d => { asked = true; d.accept(); }); await p.reload(); ok('asks before closing', asked);
  },
  async 'storage closes'() {
    const p = await start(); await write(p, 'One'); await p.evaluate(() => { const o = IDBDatabase.prototype.transaction; let once = false; IDBDatabase.prototype.transaction = function (...a) { if (!once) { once = true; this.close(); } return o.apply(this, a); }; });
    await p.keyboard.type(' two'); await wait(500); ok('opens the storage again', await label(p) === 'Saved' && (await disk(p)).includes('One two'), [await label(p), await disk(p)]); ok('without a warning', await p.locator('#alarm').isHidden() && !await p.locator('#fault').count());
  },
  async 'closes again and again'() {
    // Every few saves the storage closes. The last words must still be the ones that are kept.
    const p = await start(); await write(p, 'One'); await p.evaluate(() => { const o = IDBDatabase.prototype.transaction; let i = 0; IDBDatabase.prototype.transaction = function (...a) { if (!window.calm && ++i % 4 === 0) this.close(); return o.apply(this, a); }; });
    await p.keyboard.type(' two three four five six seven'); await p.waitForTimeout(300); await p.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved'); await p.evaluate(() => { window.calm = true; }); const d = await disk(p); ok('the newest words win', await label(p) === 'Saved' && d.includes('One two three four five six seven'), [await label(p), d]);
  },
  async 'something breaks'() {
    const p = await start(); await p.evaluate(() => navigator.serviceWorker.ready); await write(p, 'Secret plan'); await p.evaluate(() => setTimeout(() => { throw new Error('boom'); })); await p.waitForSelector('#fault'); await p.screenshot({ path: path.join(OUT, 'safety-fault.png') });
    await p.locator('#fault button').first().tap(); await wait(200); const t = await p.evaluate(() => navigator.clipboard.readText()); ok('details can be copied', /boom/.test(t) && /pocket-notes-v\d/.test(t), t); ok('without the notes', !/Secret/.test(t));
    await p.locator('#fault button').last().tap(); await p.evaluate(() => { setTimeout(() => { throw new Error('boom'); }); Promise.reject(new DOMException('x', 'AbortError')); }); await wait(300); ok('says it once', await p.locator('#fault').count() === 0);
  },
  async 'a file will not load'() { const c = await br.newContext({ ...PHONE, serviceWorkers: 'block' }), p = await c.newPage(); await p.route('**/app.js', r => r.abort()); await p.goto(B); await p.waitForSelector('#fault', { timeout: 5000 }); ok('says it could not start', /couldn’t start/.test(await p.textContent('#fault'))); },
  async 'older copy open'() {
    const c = await br.newContext(PHONE), old = await c.newPage(); c.setDefaultTimeout(9000);
    const hold = pg => pg.evaluate(() => new Promise(k => { const r = indexedDB.open('pocket-notes', 1); r.onupgradeneeded = () => r.result.createObjectStore('notes', { keyPath: 'id' }); r.onsuccess = () => { window.keep = r.result; const t = r.result.transaction('notes', 'readwrite'); t.objectStore('notes').put({ id: 'old', text: 'From before', updated: 1, created: 1, rev: 1 }); t.oncomplete = k; }; }));
    await old.goto(B + 'manifest.webmanifest'); await hold(old); const p = await c.newPage(); await p.goto(B); await p.waitForSelector('#list button', { timeout: 9000 }).catch(() => {}); ok('an older copy lets go', (await p.textContent('#list')).includes('From before'), await p.locator('#stuck').allTextContents());
    const c2 = await br.newContext(PHONE), far = await c2.newPage(); await far.goto('http://localhost:8144/apps/'); await hold(far); const q = await c2.newPage(); await q.goto(B); await q.waitForSelector('#stuck:not([hidden])', { timeout: 6000 });
    ok('or it says what to close', /Close your other/.test(await q.textContent('#stuck')) && await q.locator('#add').isHidden()); await q.locator('#more').tap(); ok('the menu still opens', await q.locator('#menu').count() === 1); await q.keyboard.press('Escape');
    await far.close(); await q.waitForSelector('#list button'); ok('then opens by itself', await q.locator('#stuck').isHidden() && await q.locator('#add').isVisible());
  }
};
await Promise.all(Object.entries(TESTS).map(async ([k, f]) => { try { await f(); } catch (e) { bad++; console.log('STOPPED', k, e.message.slice(0, 300), e.stack.split('\n').find(x => x.includes('safety.e2e'))); } }));
console.log(bad ? bad + ' failed' : 'ALL PASSED'); await br.close(); web.kill(); process.exit(bad ? 1 : 0);
