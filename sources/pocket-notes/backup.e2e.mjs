// Backups that happen by themselves. The browser's own private folder stands in for one on the device, as a test can't use the real folder picker.
// Run with: npm install && npm run e2e:backup   (set SHOTS to a folder to keep screenshots)
import { createRequire } from 'module';
import { fileURLToPath } from 'url'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.SHOTS || os.tmpdir();
const web = spawn('python3', ['-m', 'http.server', '8145', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const B = 'http://localhost:8145/apps/pocket-notes/'; let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch(), PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const pretend = () => {
  window.showDirectoryPicker = async () => { if (!navigator.userActivation.isActive) throw new DOMException('tap', 'SecurityError'); return (await navigator.storage.getDirectory()).getDirectoryHandle('Chosen', { create: true }); };
  const P = FileSystemHandle.prototype; P.queryPermission = async () => localStorage.may || 'granted'; P.requestPermission = async () => { localStorage.may = localStorage.answer || 'granted'; return localStorage.may; };
};
const boot = async (c, url = B) => { const p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERROR', e.message); }); await p.goto(url); await p.waitForSelector('#add:not([disabled])'); await wait(200); return p; };
const fresh = async (on = true) => { const c = await br.newContext(PHONE); c.setDefaultTimeout(8000); if (on) await c.addInitScript(pretend); return c; };
const press = async (p, ...names) => { await p.locator('#more').tap(); await p.locator('#menu button', { hasText: 'Settings' }).tap(); await wait(100); for (const n of names) { await p.locator('#menu button', { hasText: n }).first().tap(); await wait(150); } };
const write = async (p, t) => { await p.locator('#add').tap(); await p.keyboard.type(t); await wait(150); await p.locator('#back').tap(); await wait(100); };
/** Everything in the chosen folder: { path: text or size }. */
const tree = p => p.evaluate(async () => { const out = {}, walk = async (d, at) => { for await (const [n, h] of d.entries()) if (h.kind === 'directory') await walk(h, at + n + '/'); else { const f = await h.getFile(); out[at + n] = n.endsWith('.json') ? await f.text() : f.size; } }; await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle('Chosen', { create: true }), ''); return out; });
const today = 'notes-' + ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date().getDay()] + '.json';
const sleep = p => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
const old = p => p.evaluate(() => { const k = Object.keys(localStorage).find(x => x.endsWith('folder-last')); localStorage[k] = Date.now() - 2 * 36e5; });
const addPicture = p => p.evaluate(async () => { const c = document.createElement('canvas'); c.width = c.height = 40; c.getContext('2d').fillRect(0, 0, 20, 40); const blob = await new Promise(r => c.toBlob(r, 'image/jpeg')); await pfDb.within('pictures', 'readwrite', s => s.put({ id: 'cat123', blob, thumb: blob, created: Date.now() })); await pfDb.within('notes', 'readwrite', s => s.put({ id: 'withcat', text: 'Cat\n\n![](pn:cat123)', created: 1, updated: Date.now(), rev: 1 })); });

const TESTS = {
  async 'by itself'() {
    const c = await fresh(); let p = await boot(c); await addPicture(p); await p.reload(); await p.waitForSelector('#list button'); await write(p, 'First words');
    await press(p, 'Backups'); await p.screenshot({ path: path.join(OUT, 'backup-off.png') }); await p.locator('#menu button', { hasText: 'Back up by itself' }).tap(); await p.waitForFunction(() => /Backed up to/.test(document.querySelector('#toast').textContent));
    let t = await tree(p), d = JSON.parse(t['Pocket Notes/' + today] || '{}'); ok('writes the notes', d.notes?.some(n => n.text === 'First words'), Object.keys(t)); ok('and the picture', t['Pocket Notes/pictures/cat123.jpg'] > 100, Object.keys(t));
    await write(p, 'Second words'); await sleep(p); await wait(400); ok('not again straight away', !(await tree(p))['Pocket Notes/' + today].includes('Second words'));
    await old(p); await sleep(p); await wait(600); ok('again once it is old', (await tree(p))['Pocket Notes/' + today].includes('Second words'));
    await p.close(); p = await boot(c); await press(p, 'Backups'); await p.screenshot({ path: path.join(OUT, 'backup-on.png') }); ok('remembers the folder', /Last done .*Chosen/.test(await p.textContent('#menu')), await p.textContent('#menu')); await p.keyboard.press('Escape');
    // the picture's note goes for good, and its file goes once no backup uses it
    await p.evaluate(() => pfDb.within('notes', 'readwrite', s => s.delete('withcat'))); await p.reload(); await p.waitForSelector('#list button'); await wait(200); await press(p, 'Backups', 'Back up now'); await wait(500); ok('clears out unused pictures', !('Pocket Notes/pictures/cat123.jpg' in await tree(p)), Object.keys(await tree(p)));
    await press(p, 'Backups', 'Stop automatic'); await wait(200); await press(p, 'Backups'); ok('can be stopped', /Back up by itself/.test(await p.textContent('#menu')) && Object.keys(await tree(p)).length === 1);
  },
  async 'new phone'() {
    const c = await fresh(); let p = await boot(c); await addPicture(p); await p.reload(); await p.waitForSelector('#list button'); await press(p, 'Backups', 'Back up by itself'); await wait(600);
    // Lose everything but the folder.
    await p.goto(B + 'manifest.webmanifest'); await p.evaluate(async () => { localStorage.clear(); for (const n of ['pocket-notes', 'pocket-notes-folder']) await new Promise(r => { const x = indexedDB.deleteDatabase(n); x.onsuccess = x.onerror = x.onblocked = r; }); });
    await p.close(); p = await boot(c); ok('starts empty', await p.locator('#list [data-id]').count() === 0); await write(p, 'New phone'); await press(p, 'Backups', 'Back up by itself'); await p.waitForSelector('#ask[open]'); ok('offers the old notes', /with 1 note\./.test(await p.textContent('#askText')), await p.textContent('#askText'));
    const t = await tree(p); ok('leaves the old backup alone', t['Pocket Notes/' + today].includes('Cat') && t['Pocket Notes 2/' + today].includes('New phone') && !t['Pocket Notes 2/' + today].includes('Cat'), Object.keys(t));
    await p.locator('#askYes').tap(); await wait(800); ok('brings them back', /Cat/.test(await p.textContent('#list')) && await p.evaluate(async () => (await pfDb.within('pictures', 'readonly', s => s.get('cat123')))?.blob.type) === 'image/jpeg');
  },
  async 'damaged file'() {
    const c = await fresh(), p = await boot(c); await write(p, 'Whole'); await press(p, 'Backups', 'Back up by itself'); await wait(500);
    await p.evaluate(async today => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Chosen')).getDirectoryHandle('Pocket Notes'); const text = await (await (await d.getFileHandle(today)).getFile()).text(); const put = async (n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }; await put(today === 'notes-monday.json' ? 'notes-tuesday.json' : 'notes-monday.json', text.replace('Whole', 'Rescued').replace(/"id": "[^"]+"/, '"id": "other1"')); await put(today, text.slice(0, 60)); }, today);
    await press(p, 'Backups', 'Restore from a folder'); await wait(500); ok('falls back to another day', /Rescued/.test(await p.textContent('#list')), await p.textContent('#toast'));
  },
  async 'permission lapses'() {
    const c = await fresh(); let p = await boot(c); await write(p, 'Hello'); await press(p, 'Backups', 'Back up by itself'); await wait(500); await p.evaluate(() => { localStorage.may = 'prompt'; }); await p.close();
    p = await boot(c); await p.waitForFunction(() => /have stopped/.test(document.querySelector('#toast').textContent)); await p.screenshot({ path: path.join(OUT, 'backup-ask.png') }); await write(p, 'More'); await p.locator('#toast button').tap(); await wait(600); ok('one tap carries on', (await tree(p))['Pocket Notes/' + today].includes('More'), await p.textContent('#toast'));
  },
  async 'folder gone'() {
    const c = await fresh(), p = await boot(c); await write(p, 'Hello'); await press(p, 'Backups', 'Back up by itself'); await wait(500); await p.evaluate(async () => (await navigator.storage.getDirectory()).removeEntry('Chosen', { recursive: true })); await press(p, 'Backups', 'Back up now'); await wait(500); ok('says so', /didn’t work/.test(await p.textContent('#toast')), await p.textContent('#toast'));
    await p.locator('#toast button').tap(); await wait(200); ok('and how to fix it', /Try again/.test(await p.textContent('#menu')));
  },
  async 'no folder access'() {
    const c = await fresh(false); await c.addInitScript(() => { delete window.showDirectoryPicker; }); const p = await boot(c); for (const t of ['a', 'b', 'c']) await write(p, t);
    await p.evaluate(() => pfDb.within('notes', 'readwrite', s => { s.getAll().onsuccess = e => e.target.result.forEach(n => s.put({ ...n, created: Date.now() - 8 * 864e5 })); })); await p.reload(); await p.waitForFunction(() => /never been backed up/.test(document.querySelector('#toast').textContent)); ok('reminds after a week', true);
    await press(p, 'Backups'); ok('offers only a file', !/folder/.test(await p.textContent('#menu')) && /Save a backup file/.test(await p.textContent('#menu')), await p.textContent('#menu'));
  }
};
await Promise.all(Object.entries(TESTS).map(async ([k, f]) => { try { await f(); } catch (e) { bad++; console.log('STOPPED', k, e.message.slice(0, 300), e.stack.split('\n').find(x => x.includes('backup.e2e'))); } }));
console.log(bad ? bad + ' failed' : 'ALL PASSED'); await br.close(); web.kill(); process.exit(bad ? 1 : 0);
