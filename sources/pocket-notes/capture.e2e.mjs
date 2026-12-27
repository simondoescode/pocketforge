// Text reading, the document scanner and voice notes, in a real browser with a pretend microphone.
// Run with: npm install && npm run e2e:capture   (set SHOTS to a folder to keep screenshots)
import { createRequire } from 'module';
import { fileURLToPath } from 'url'; import os from 'os'; import path from 'path'; import fs from 'fs'; import { spawn } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.SHOTS || os.tmpdir();
const kids = [spawn('python3', ['-m', 'http.server', '8133', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }), spawn('node', ['node_modules/.bin/peerjs', '--port', '9001', '--host', '127.0.0.1'], { stdio: 'ignore', cwd: HERE })];
await new Promise(r => setTimeout(r, 1500));
const B = 'http://localhost:8133/apps/pocket-notes/'; let bad = 0; const errs = [];
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); };
const br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
try {
  const phone = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true, permissions: ['microphone'] }); phone.setDefaultTimeout(8000);
  const p = await phone.newPage(), watch = (pg, n) => { pg.on('pageerror', e => errs.push(n + ' ' + e.message + (e.stack || '').split('\n')[1])); pg.on('console', m => m.type() === 'error' && errs.push(n + ' ' + m.text())); }; watch(p, 'phone');
  const w = ms => p.waitForTimeout(ms), shot = n => p.screenshot({ path: path.join(OUT, `capture-${n}.png`) }), menu = async (pg, t) => { await pg.locator('#menu button', { hasText: t }).first().click(); await pg.waitForTimeout(120); };
  const notes = () => p.evaluate(() => pfDb.within('notes', 'readonly', s => s.getAll()));
  await p.goto(B); await p.waitForSelector('#add');
  // a receipt photographed at an angle on a dark table, with a shadow across it
  const photo = Buffer.from(await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 2400; c.height = 3000; const g = c.getContext('2d'); g.fillStyle = '#4a3323'; g.fillRect(0, 0, 2400, 3000);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(20,10,5,${i % 5 / 25})`; g.fillRect(0, i * 50, 2400, 24); }
    g.save(); g.translate(1200, 1500); g.rotate(.09); g.fillStyle = '#f3efe4'; g.fillRect(-800, -1150, 1600, 2300); g.fillStyle = '#26262b'; g.font = 'bold 120px sans-serif'; g.fillText('GREENWAY GARDEN', -700, -850); g.font = '84px sans-serif';
    ['Tomato seeds 2.40', 'Watering can 14.99', 'Terracotta pots 9.50', 'Total 26.89', 'Thank you, call again'].forEach((t, i) => g.fillText(t, -700, -550 + i * 190)); g.restore();
    const s = g.createLinearGradient(0, 0, 2400, 0); s.addColorStop(0, 'rgba(0,0,0,.45)'); s.addColorStop(.7, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, 2400, 3000); return c.toDataURL('image/jpeg', .9).split(',')[1];
  }), 'base64'), file = { name: 'r.jpg', mimeType: 'image/jpeg', buffer: photo };
  // scan it
  await p.locator('#add').tap(); await p.locator('[data-tool=picture]').scrollIntoViewIfNeeded(); await p.locator('[data-tool=picture]').tap(); const [ch] = await Promise.all([p.waitForEvent('filechooser'), menu(p, 'Scan a document')]); await ch.setFiles(file);
  await p.waitForSelector('#cropBox canvas, #cropBox img, #cropBox svg'); await w(500); await shot(1); await p.locator('#cropUse').tap(); await p.waitForSelector('#sheet canvas'); await w(300);
  const shape = await p.evaluate(() => { const c = document.querySelector('#sheet canvas'); return c.height / c.width; }); ok('found and straightened the page', Math.abs(shape - 2300 / 1600) < .05, shape);
  const corner = () => p.evaluate(() => { const c = document.querySelector('#sheet canvas'), at = (x, y) => [...c.getContext('2d').getImageData(c.width * x, c.height * y, 1, 1).data].slice(0, 3); return [at(.04, .5), at(.96, .5)]; });
  await shot(2); const lit1 = await corner(); ok('shadow fades in colour', Math.abs(lit1[0][0] - lit1[1][0]) < 20, lit1); await p.locator('#looks button', { hasText: 'Black' }).tap(); await w(700); const lit = await corner(); ok('shadow gone', lit.flat().every(v => v > 235), lit); await shot(3);
  const [ch2] = await Promise.all([p.waitForEvent('filechooser'), p.locator('#pageAdd').tap()]); await ch2.setFiles(file); await w(1500); await p.locator('#cropUse').tap(); await p.waitForFunction(() => document.querySelector('#pageNote').textContent === 'Page 2 of 2'); await p.locator('#pageTurn').scrollIntoViewIfNeeded(); await p.locator('#pageTurn').tap(); await w(600);
  ok('turned', await p.evaluate(() => { const c = document.querySelector('#sheet canvas'); return c.width > c.height; })); await p.locator('#pageDown').scrollIntoViewIfNeeded(); await p.locator('#pageUp').tap(); await w(600); ok('moved', (await p.locator('#pageNote').textContent()) === 'Page 1 of 2'); await p.locator('#pageDown').tap(); await w(500);
  await p.locator('#pagesDone').tap(); await p.waitForFunction(() => document.querySelectorAll('.ProseMirror figure img[src]').length === 2); let n = (await notes())[0]; ok('scan saved', /^Scan, .*\n\n!\[\]\(pn:\w+\)\n\n!\[\]\(pn:\w+\)$/.test(n.text), n.text); await shot(4);
  // read it
  await p.locator('.ProseMirror figure button').first().tap(); await p.locator('#picText').tap(); await p.waitForFunction(() => !document.querySelector('#readerText').hidden, null, { timeout: 40000 }); const words = await p.inputValue('#readerText'); ok('read the text', /GREENWAY GARDEN/.test(words) && /Watering can 14.99/.test(words) && /26.89/.test(words), words); await shot(5);
  await p.locator('#readerAdd').tap(); await w(300); n = (await notes())[0]; ok('text added', /\)\n\nGREENWAY[\s\S]*\n\n!\[/.test(n.text), n.text); await p.locator('#toast button').tap(); await w(300);
  // pdf
  await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async d => { window.sent = [...new Uint8Array(await d.files[0].arrayBuffer())]; }; });
  await p.locator('#do').tap(); await menu(p, 'PDF'); await p.locator('#toast button', { hasText: 'Share or save' }).tap(); await p.waitForFunction(() => window.sent); { fs.writeFileSync(path.join(OUT, 'capture.pdf'), Buffer.from(await p.evaluate(() => window.sent))); const s = fs.readFileSync(path.join(OUT, 'capture.pdf')).toString('latin1'), at = +/startxref\n(\d+)/.exec(s)[1]; ok('pdf', s.slice(at, at + 4) === 'xref' && (s.match(/\/Type \/Page /g) || []).length === 2 && [...s.slice(at).matchAll(/^(\d{10}) 00000 n/gm)].every((m, i) => s.slice(+m[1]).startsWith(`${i + 1} 0 obj`))); }
  await p.locator('#back').tap(); await p.waitForFunction(async () => (await pfDb.within('words', 'readonly', s => s.count())) === 2, null, { timeout: 30000 }); ok('second page read quietly', true);
  await p.fill('#find', 'greenway'); await w(200); ok('found by its words', await p.locator('#list button').count() === 1 && (await p.locator('#list button').textContent()).includes('Found in a picture')); await p.fill('#find', '');
  // record
  await p.locator('#add').tap(); await p.keyboard.type('Call with Sam'); await p.locator('[data-tool=mic]').scrollIntoViewIfNeeded(); await p.locator('[data-tool=mic]').tap(); await p.waitForSelector('#recbar:not([hidden])'); await w(1300); await shot(6);
  await p.locator('#recPause').tap(); const t1 = await p.textContent('#recTime'); await w(1300); ok('pause holds the clock', t1 === await p.textContent('#recTime')); await p.locator('#recPause').tap(); await p.locator('#back').tap(); await w(1500); ok('still recording from the list', await p.locator('#recbar').isVisible());
  await p.locator('#recSave').tap(); await w(600); n = (await notes()).find(x => x.text.startsWith('Call')); ok('saved to its own note', /^Call with Sam\n\n!\[\]\(pn:au[345]-\w+\)$/.test(n?.text), n?.text); await p.locator('#toast button').tap(); await p.locator('.sound .go').tap(); await w(900); ok('plays', await p.evaluate(() => +document.querySelector('.sound input').value > .2)); await shot(7);
  await p.locator('.sound .go').tap(); await p.locator('#back').tap(); ok('chip', await p.locator('#chips button', { hasText: 'Recordings' }).count() === 1);
  // closed in the middle of a recording
  await p.goto(B + '?new=voice'); await p.waitForSelector('#recbar:not([hidden])'); await w(5600); p.once('dialog', d => d.accept()); await p.goto('about:blank'); await p.goto(B + 'manifest.webmanifest'); const q = await phone.newPage(); watch(q, 'again');
  await q.addInitScript(() => { const now = Date.now; Date.now = () => now() + 60e3; }); await q.goto(B); await q.waitForFunction(() => document.querySelector('#toast').textContent.includes('Rescued')); ok('rescued', await q.locator('#list button', { hasText: 'Voice note 0:05' }).count() === 1); await q.close(); await p.goto(B); await p.waitForSelector('#list button');
  // backup
  await p.locator('#more').tap(); await w(100); await shot(8); const [b] = await Promise.all([p.waitForEvent('download'), menu(p, 'Back up')]); await b.saveAs(path.join(OUT, 'capture.zip')); const c2 = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), r = await c2.newPage(); watch(r, 'restored'); await r.goto(B); await r.waitForSelector('#add'); await r.setInputFiles('#file', path.join(OUT, 'capture.zip')); await r.waitForFunction(() => document.querySelector('#toast').textContent.startsWith('Restored'));
  const got = await r.evaluate(async () => ({ pics: (await pfDb.within('pictures', 'readonly', s => s.getAll())).map(x => x.blob.type).sort(), words: await pfDb.within('words', 'readonly', s => s.count()) })); ok('backup holds it all', got.pics.join() === 'audio/webm,audio/webm,image/jpeg,image/jpeg' && got.words === 2, got); await c2.close();
  // laptop
  const lap = await br.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['microphone'] }), l = await lap.newPage(); watch(l, 'laptop'); await l.goto(B + '?broker=9001'); await l.waitForFunction(() => document.querySelector('#pairState').textContent.includes('Waiting'), null, { timeout: 15000 }); const code = await l.evaluate(() => sessionStorage['pocket-notes-code']);
  await p.goto(B + '?broker=9001'); await p.waitForSelector('#list button'); await p.locator('#more').tap(); await menu(p, 'Connect a laptop'); await p.fill('#paste', code); await p.locator('#typed button').tap(); await l.waitForSelector('#list button', { timeout: 20000 }); await w(800);
  await l.fill('#find', 'terracotta'); await w(200); ok('laptop finds it by its words', await l.locator('#list button').count() === 1); await l.fill('#find', ''); await l.locator('#list button', { hasText: 'Call with Sam' }).click(); await l.locator('.sound .go').click(); await l.waitForFunction(() => +document.querySelector('.sound input').value > .1); ok('recording plays on the laptop', true); await l.screenshot({ path: path.join(OUT, 'capture-9.png') });
  await l.locator('[data-tool=mic]').click(); await w(1500); await l.locator('#recSave').click(); await l.waitForFunction(() => document.querySelectorAll('.sound').length === 2 && document.querySelector('#saved').textContent === 'Saved on your phone'); ok('laptop recording saved on phone', await p.evaluate(async () => (await pfDb.within('pictures', 'readonly', s => s.getAllKeys())).filter(k => k.startsWith('au')).length) === 3);
  ok('laptop kept nothing', await l.evaluate(async () => (await pfDb.within('inbox', 'readonly', s => s.count())) + (await pfDb.within('pictures', 'readonly', s => s.count()))) === 0);
} catch (e) { bad++; console.log('STOPPED', e.message.slice(0, 500), e.stack.split('\n').filter(x => x.includes('e2e.mjs'))[0]); }
console.log('errors', errs); console.log(bad ? bad + ' failed' : 'ALL PASSED'); await br.close(); kids.forEach(k => k.kill()); process.exit(bad ? 1 : 0);
