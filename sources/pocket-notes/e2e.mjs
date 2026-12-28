// The whole app in a real browser: a phone, a second phone and a laptop. Needs internet for the YouTube preview.
// Run with: npm install && npm run e2e   (set SHOTS to a folder to keep screenshots)
import { createRequire } from 'module';
import { fileURLToPath } from 'url'; import os from 'os'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.SHOTS || os.tmpdir();
import { spawn } from 'child_process'; import fs from 'fs';
const kids = [spawn('python3', ['-m', 'http.server', '8123', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }), spawn('node', ['node_modules/.bin/peerjs', '--port', '9000', '--host', '127.0.0.1'], { stdio: 'ignore', cwd: HERE })];
await new Promise(r => setTimeout(r, 2500));
const B = 'http://localhost:8123/apps/pocket-notes/'; let bad = 0; const errs = [];
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); };
const br = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {});
try {
  const phone = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true });
  phone.setDefaultTimeout(6000); const p = await phone.newPage(); const watch = (pg, n) => { pg.on('pageerror', e => errs.push(n + ' ' + e.message + (e.stack || '').split('\n')[1])); pg.on('console', m => m.type() === 'error' && errs.push(n + ' ' + m.text())); }; watch(p, 'phone');
  // an old, version 1 database must survive
  await p.route('**/seed', r => r.fulfill({ contentType: 'text/html', body: 'x' })); await p.goto(B + 'seed');
  await p.evaluate(() => new Promise(res => { const r = indexedDB.open('pocket-notes', 1); r.onupgradeneeded = () => r.result.createObjectStore('notes', { keyPath: 'id' }); r.onsuccess = () => { const t = r.result.transaction('notes', 'readwrite'); const s = t.objectStore('notes'), now = Date.now();
    s.put({ id: 'old1', text: 'Shopping #food\n\n- [ ] milk\n- [ ] eggs\n- [ ] bread', pinned: false, created: now, updated: now, deleted: null, rev: 1, by: 'phone' });
    s.put({ id: 'old2', text: 'Work plan #work\n\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ', pinned: false, created: now, updated: now - 5e6, deleted: null, rev: 1, by: 'phone' });
    t.oncomplete = () => { r.result.close(); res(); }; }; }));
  await p.goto(B); await p.waitForSelector('#list button'); ok('old notes kept', await p.locator('#list button').count() === 2);
  const notes = pg => pg.evaluate(async () => { const db = await pfDb.open(); const l = await new Promise(r => { const q = db.transaction('notes').objectStore('notes').getAll(); q.onsuccess = () => r(q.result); }); db.close(); return Object.fromEntries(l.map(n => [n.id, n])); });
  const menu = async (pg, t) => { await pg.locator('#menu button', { hasText: t }).first().click(); await pg.waitForTimeout(120); };
  const w = ms => p.waitForTimeout(ms);
  // checklist
  await p.locator('[data-id=old1]').tap(); await p.locator('#do').tap(); await menu(p, 'Move ticked'); await p.locator('.ProseMirror input').first().tap(); await w(300);
  let n = (await notes(p)).old1; ok('ticked sinks', n.sink && n.text.endsWith('- [ ] eggs\n- [ ] bread\n- [x] milk'), n.text);
  await p.locator('.ProseMirror input').last().tap(); await w(300); n = (await notes(p)).old1; ok('untick stays among the rest', n.text.endsWith('eggs\n- [ ] bread\n- [ ] milk'), n.text);
  await p.locator('.ProseMirror input').nth(1).tap(); await w(200); await p.locator('#do').tap(); await menu(p, 'Delete ticked'); await w(200); n = (await notes(p)).old1; ok('delete ticked', !n.text.includes('bread') && n.text.includes('milk'), n.text);
  // colour
  await p.locator('#do').tap(); await menu(p, 'Colour'); await p.locator('#swatches button', { hasText: 'Green' }).tap(); await w(200); ok('colour', (await notes(p)).old1.colour === 'green');
  // picture
  const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 3000; c.height = 2000; const g = c.getContext('2d'); const q = g.createLinearGradient(0, 0, 3000, 2000); q.addColorStop(0, '#e8a13c'); q.addColorStop(1, '#2b5d8a'); g.fillStyle = q; g.fillRect(0, 0, 3000, 2000); g.fillStyle = '#fff'; g.beginPath(); g.arc(2100, 700, 300, 0, 7); g.fill(); return c.toDataURL('image/png').split(',')[1]; });
  const file = { name: 'IMG_1.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') };
  await p.locator('[data-tool=picture]').scrollIntoViewIfNeeded(); await p.locator('[data-tool=picture]').tap(); const [ch] = await Promise.all([p.waitForEvent('filechooser'), menu(p, 'Choose pictures')]); await ch.setFiles(file);
  await p.waitForSelector('.ProseMirror figure img[src]'); await w(400); n = (await notes(p)).old1; ok('picture in note', /!\[\]\(pn:\w+\)/.test(n.text), n.text);
  await p.screenshot({ path: path.join(OUT, 'notes-1.png') });
  await p.locator('.ProseMirror figure button').tap(); await w(400); await p.screenshot({ path: path.join(OUT, 'notes-2.png') }); const size = await p.evaluate(() => document.querySelector('#stage img').naturalWidth); ok('shrunk to 2000', size === 2000, size);
  await p.locator('#picCaption').tap(); await p.fill('#caption', 'Sunset [beach]'); await p.locator('#captioner .main').tap(); await w(200); await p.locator('#viewBar [data-close]').tap(); n = (await notes(p)).old1; ok('caption', n.text.includes('![Sunset \\[beach\\]](pn:'), n.text);
  await p.locator('#back').tap(); await w(100);
  // youtube
  await p.locator('[data-id=old2]').tap(); await w(2500); n = (await notes(p)).old2; ok('video title', /\[.*Never Gonna.*\]\(/i.test(n.text), n.text); await p.screenshot({ path: path.join(OUT, 'notes-3.png') });
  await p.locator('.lcard .icon').tap(); await menu(p, 'plain link'); await w(200); n = (await notes(p)).old2; ok('plain link', n.text.includes('"plain link"') && !await p.locator('.lcard').count(), n.text);
  await p.locator('.ProseMirror a').tap(); await w(200); await p.locator('#carded').tap(); await w(200); ok('card again', await p.locator('.lcard').count() === 1);
  // typing a link then Enter
  await p.locator('#back').tap(); await p.locator('#add').tap(); await p.keyboard.type('Recipes'); await p.keyboard.press('Enter'); await p.keyboard.type('https://www.bbcgoodfood.com/recipes/soup'); await p.keyboard.press('Enter'); await p.keyboard.type('try this #food'); await w(200);
  ok('typed card', await p.locator('.lcard').count() === 1); let all = Object.values(await notes(p)); ok('typed text', all.some(x => x.text === 'Recipes\n\nhttps://www.bbcgoodfood.com/recipes/soup\n\ntry this #food'), all.map(x => x.text)); await p.screenshot({ path: path.join(OUT, 'notes-4.png') });
  await p.locator('#back').tap(); await w(100);
  // share, through the real service worker
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForSelector('#list button');
  const share = async (o, f) => { await p.evaluate(({ o, f }) => { const m = document.createElement('form'); m.method = 'post'; m.enctype = 'multipart/form-data'; m.action = './share'; for (const k in o) { const i = document.createElement('input'); i.name = k; i.value = o[k]; m.append(i); } if (f) { const i = document.createElement('input'); i.type = 'file'; i.name = 'pictures'; const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(f), c => c.charCodeAt(0))], 'a.png', { type: 'image/png' })); i.files = d.files; m.append(i); } document.body.append(m); m.submit(); }, { o, f }); await p.waitForURL(u => !u.search && !u.pathname.endsWith('share')).catch(() => {}); await w(1500); };
  await share({ title: 'Leek pie', text: 'https://food.com/pie' }); all = Object.values(await notes(p)); ok('shared link', all.some(x => x.text === '[Leek pie](https://food.com/pie)'), all.map(x => x.text)); await p.screenshot({ path: path.join(OUT, 'notes-5.png') });
  await p.locator('#toast button').tap(); await w(200); await p.locator('#chooserList button', { hasText: 'Recipes' }).tap(); await w(300); all = Object.values(await notes(p)); ok('added to another', all.some(x => x.text.startsWith('Recipes') && x.text.endsWith('[Leek pie](https://food.com/pie)')) && all.find(x => x.text.startsWith('[Leek')).deleted);
  await p.locator('#back').tap(); await share({ title: 'a.png', text: '' }, png); all = Object.values(await notes(p)); ok('shared picture', all.some(x => /^!\[\]\(pn:\w+\)$/.test(x.text)), all.map(x => x.text)); await p.locator('#back').tap();
  await w(500); await p.goto(B + '?new=list'); await w(500); ok('shortcut checklist', await p.locator('.ProseMirror input').count() === 1); await p.locator('#back').tap(); await w(200); ok('empty checklist dropped', !Object.values(await notes(p)).some(x => x.text === '- [ ]'));
  // list and cards
  await p.screenshot({ path: path.join(OUT, 'notes-6.png') }); await p.locator('#look').tap(); await w(400); await p.screenshot({ path: path.join(OUT, 'notes-7.png') });
  await p.locator('#chips button', { hasText: '#food' }).tap(); await w(100); const a1 = await p.locator('#list button').count(); await p.locator('#chips button', { hasText: 'Pictures' }).tap(); await w(100); ok('two filters', a1 === 2 && await p.locator('#list button').count() === 1, a1);
  await p.locator('#chips button', { hasText: 'Pictures' }).tap();
  // tags: hold with a finger
  const cdp = await phone.newCDPSession(p), holdOn = async l => { await l.scrollIntoViewIfNeeded(); await w(150); const b = await l.boundingBox(), t = [{ x: b.x + b.width / 2, y: b.y + 20 }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t }); await w(650); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await w(200); };
  await holdOn(p.locator('#chips button', { hasText: '#food' })); ok('hold opens tag', await p.locator('#tagger').isVisible()); await p.fill('#tagName', 'work'); ok('merge warning', (await p.locator('#tagNote').textContent()).includes('one')); await p.screenshot({ path: path.join(OUT, 'notes-8.png') }); await p.locator('#tagSave').tap(); await w(300);
  all = Object.values(await notes(p)); ok('merged', !all.some(x => x.text.includes('#food')) && all.filter(x => x.text.includes('#work')).length === 3); await p.locator('#toast button').tap(); await w(300); ok('merge undone', Object.values(await notes(p)).filter(x => x.text.includes('#food')).length === 2);
  if (await p.locator('#chips [aria-pressed=true]').count()) await p.locator('#chips [aria-pressed=true]').first().tap();
  // select
  await holdOn(p.locator('#list button').first()); ok('hold selects', await p.locator('#picks').isVisible() && (await p.locator('#picked').textContent()) === '1 selected'); await p.locator('#list button').nth(1).tap(); await p.screenshot({ path: path.join(OUT, 'notes-9.png') });
  await p.locator('[data-all=tag]').tap(); await p.fill('#tagName', 'both'); await p.locator('#tagSave').tap(); await w(300); ok('bulk tag', Object.values(await notes(p)).filter(x => x.text.includes('#both')).length === 2);
  await holdOn(p.locator('#list button').first()); await p.locator('[data-all=archive]').tap(); await w(300); ok('archived', Object.values(await notes(p)).filter(x => x.archived).length === 1);
  await p.locator('#more').tap(); await menu(p, /^Archive/); ok('archive shows it', (await p.locator('#where').textContent()) === 'Archive' && await p.locator('#list button').count() === 1); await p.locator('#more').tap(); await menu(p, /^Notes/);
  // backup and restore into a clean browser
  await p.locator('#more').tap(); await w(200); await p.screenshot({ path: path.join(OUT, 'notes-10.png') }); const [dl] = await Promise.all([p.waitForEvent('download'), menu(p, 'Settings').then(() => menu(p, 'Backups')).then(() => menu(p, 'Save a backup file'))]); await dl.saveAs(path.join(OUT, 'notes-backup.zip'));
  const c2 = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), q = await c2.newPage(); watch(q, 'second'); await q.goto(B); await q.waitForSelector('#add'); await q.setInputFiles('#file', path.join(OUT, 'notes-backup.zip')); await q.waitForTimeout(1500);
  const A = await notes(p), C = await notes(q); ok('restored all', Object.keys(A).length === Object.keys(C).length && Object.keys(A).every(k => ['text', 'colour', 'archived', 'sink'].every(f => (A[k][f] || '') === (C[k][f] || '')))); await q.locator('[data-id=old1]').tap(); await q.waitForSelector('.ProseMirror figure img[src]', { timeout: 4000 }).then(() => ok('restored picture', true), () => ok('restored picture', false)); await c2.close();
  // laptop
  const lap = await br.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }), l = await lap.newPage(); watch(l, 'laptop'); await l.goto(B + '?broker=9000'); await l.waitForFunction(() => document.querySelector('#pairState').textContent.includes('Waiting'), null, { timeout: 15000 });
  const code = await l.evaluate(() => sessionStorage['pocket-notes-code']); await p.goto(B + '?broker=9000'); await p.waitForSelector('#list button'); await p.locator('#more').tap(); await menu(p, 'Connect a laptop'); await p.fill('#paste', code); await p.locator('#typed button').tap();
  await l.waitForSelector('#list button', { timeout: 20000 }); await w(1500); await l.locator('[data-id=old1]').click(); await l.waitForSelector('.ProseMirror figure img[src]', { timeout: 8000 }); ok('picture reaches laptop', true); await w(500); await l.screenshot({ path: path.join(OUT, 'notes-11.png') });
  await l.locator('#add').click(); await l.keyboard.type('From the laptop'); const [ch2] = await Promise.all([l.waitForEvent('filechooser'), l.locator('[data-tool=picture]').click().then(() => menu(l, 'Choose pictures'))]); await ch2.setFiles(file); await l.waitForSelector('.ProseMirror figure img[src]'); await l.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved on your phone', null, { timeout: 15000 }); await w(500);
  const pn = Object.values(await notes(p)).find(x => x.text.startsWith('From the laptop')); const id = /pn:(\w+)/.exec(pn?.text || '')?.[1]; ok('laptop picture saved on phone', id && await p.evaluate(async id => { const x = await pfDb.within('pictures', 'readonly', s => s.get(id)); return x?.blob.size > 1000 && x.thumb.size > 100; }, id), pn);
  await l.locator('.ProseMirror figure button').click(); await w(500); await l.keyboard.press('Escape');
  await l.locator('#look').click(); await w(300); await l.screenshot({ path: path.join(OUT, 'notes-12.png') }); await l.locator('#back').click(); await w(400); await l.screenshot({ path: path.join(OUT, 'notes-13.png') });
  // offline
  await p.locator('#link button').tap(); await phone.setOffline(true); await p.goto(B); await p.waitForSelector('#list button'); await p.locator('[data-id=old2]').tap(); await w(500); ok('offline card has its picture', await p.locator('.tile.video img').count() === 1);
} catch (e) { bad++; console.log('STOPPED', e.message.slice(0, 900), e.stack.split('\n').filter(x => x.includes('e2e.mjs'))[0]); }
console.log('errors', errs); console.log(bad ? bad + ' failed' : 'ALL PASSED'); await br.close(); kids.forEach(k => k.kill()); process.exit(bad ? 1 : 0);
