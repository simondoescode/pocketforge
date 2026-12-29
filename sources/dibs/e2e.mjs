// Plays the real page with pretend registries: searching, links to every screen, back, the shortlist, limits and offline.
// Run with: npm install && npm run build && npm run e2e   (add a folder name to save pictures there)
import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import path from 'path'; import { spawn } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.argv[2];
const web = spawn('python3', ['-m', 'http.server', '8151', '--bind', '127.0.0.1', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1000));
const B = 'http://127.0.0.1:8151/apps/dibs/'; let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch(), open = { 'access-control-allow-origin': '*' };
// tinker is taken, lolly is premium, faff isn't for sale, and the rest cost $5 and then $9.
const answer = n => /^(tinker|faff)\./.test(n) ? { domain: n, available: false } : { domain: n, available: true, years: 1, price: /^lolly/.test(n) ? 258.5 : 5, renewalPrice: /^lolly/.test(n) ? 258.5 : 9, premium: /^lolly/.test(n) };
async function start(hash = '', { view = [393, 852], dark, saved, limit = 1e9, slow = 0, sw = 'block' } = {}) {
  const c = await br.newContext({ viewport: { width: view[0], height: view[1] }, colorScheme: dark ? 'dark' : 'light', hasTouch: true, serviceWorkers: sw, permissions: ['clipboard-read', 'clipboard-write'] }); c.setDefaultTimeout(6000);
  let asked = 0; c.registry = 0; c.asked = [];
  await c.route('**/domains/search', async r => { const n = [...new Set(new URLSearchParams(r.request().postData()).getAll('domains'))]; asked += n.length; c.asked.push(...n); await wait(slow); return asked > limit ? r.fulfill({ status: 429, headers: open, json: { retryAfter: { value: 300 } } }) : r.fulfill({ headers: open, json: { results: n.map(answer) } }); });
  await c.route('**/tlds/supported', r => r.fulfill({ headers: open, json: ['link', 'page', 'fun', 'surf'] }));
  await c.route('**/resolve?**', r => { const n = new URL(r.request().url()).searchParams.get('name'); return r.fulfill({ headers: open, json: n.startsWith('tinker.') || n === 'pizza' ? { Status: 0, Answer: [{ type: 2, name: n + '.' }] } : { Status: 3 } }); });
  await c.route(/\/rdap[./]|\/rdap\/|rdap\./, r => { c.registry++; return r.fulfill({ status: 404, headers: open }); });
  if (saved) await c.addInitScript(s => { if (location.protocol !== "about:" && !localStorage.dibs) localStorage.dibs = s; }, JSON.stringify(saved));
  const p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERROR', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { bad++; console.log('CONSOLE', m.text().slice(0, 300)); } });
  await p.goto(B + hash); await p.waitForSelector('#root main', { state: 'attached' }); return p;
}
const at = p => p.evaluate(() => decodeURIComponent(location.hash)), has = (p, t) => p.getByText(t).first().isVisible().catch(() => false), done = p => p.waitForFunction(() => /Checked \d+ [A-Z]/.test(document.body.innerText));
const back = async p => { await p.goBack(); await wait(250); }, names = p => p.$$eval('#found [data-name]', r => r.map(x => x.dataset.name)), pic = async (p, n) => { if (OUT) { await wait(350); await p.screenshot({ path: path.join(OUT, n + '.png') }); } };
const fits = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const old = { words: 'tinker', ends: ['link'], real: true, found: [], when: 0, stars: [{ name: 'magpie.link', word: 'magpie', end: 'link', is: 'free', cost: [7, 7], premium: false, when: 1 }] };

const jobs = {
  async search() {
    const p = await start(); ok('starts empty, and says what to do', await p.isDisabled('#go') && await has(p, 'Add a word to start.')); await pic(p, 'a-empty');
    await p.fill('#words', 'tinker faff lolly bodge'); await wait(500); ok('the address follows the form', await at(p) === '#/?words=tinker,faff,lolly,bodge&ends=link,page,fun,surf', await at(p));
    const box = await p.locator('#go').boundingBox(); ok('the button is on screen', box.y + box.height < 852, box); await pic(p, 'b-search');
    await p.click('#go'); await done(p); ok('goes to the results', (await at(p)) === '#/results?show=free&sort=price&price=std', await at(p));
    ok('premium names are hidden', (await names(p)).join() === 'bodge.fun,bodge.link,bodge.page,bodge.surf', await names(p)); await p.click('#less'); await wait(100); ok('and can be shown', (await names(p)).length === 8); await pic(p, 'c-results');
    await p.getByRole('button', { name: 'Taken 8' }).click(); await wait(500); ok('taken and not for sale', (await names(p)).length === 8 && await has(p, 'Not for sale') && (await at(p)).includes('show=taken'), await at(p));
    await p.click('#tune'); await pic(p, 'd-sort'); await p.getByRole('menuitem', { name: 'A to Z' }).click(); await wait(500); ok('sorting is in the address', (await at(p)).includes('sort=az'));
    await p.getByRole('button', { name: 'Free 8' }).click(); await p.locator('[data-name="lolly.link"] [role=button], [data-name="lolly.link"] .MuiListItemButton-root').first().click(); await wait(350); ok('a name has its own address', await at(p) === '#/name/lolly.link' && await has(p, '$1,292.50'), await at(p)); await pic(p, 'e-name');
    await p.click('#keep'); await back(p); ok('back goes to the results', (await at(p)).startsWith('#/results')); await back(p); ok('then to the search, words kept', (await at(p)).startsWith('#/?words=tinker') && await p.inputValue('#words') === 'tinker faff lolly bodge', await at(p)); ok('nothing is too wide', await fits(p));
  },
  async picking() {
    const p = await start('#/?words=magpie,faff&ends=link'); await p.click('#toends'); await wait(350); ok('endings have an address', await at(p) === '#/endings'); await pic(p, 'f-endings');
    await p.getByRole('button', { name: /^\.fun/ }).first().click(); await p.fill('#more', '.pizza'); await p.getByRole('button', { name: 'Add', exact: true }).click(); await p.waitForFunction(() => /Added .pizza/.test(document.body.innerText)); await p.getByRole('button', { name: 'Done' }).click(); await wait(500);
    ok('picked endings come back to the search', (await at(p)).endsWith('ends=link,fun,pizza'), await at(p));
    await p.getByRole('button', { name: 'Similar words' }).click(); await wait(300); ok('faff has nothing similar, and says so', await has(p, /Nothing like “faff”/)); await p.getByRole('button', { name: 'magpie', exact: true }).click(); await p.waitForSelector('#alike button, #alike [role=button]'); await wait(200); ok('similar words have an address', await at(p) === '#/similar/magpie', await at(p));
    await p.locator('#alike > *', { hasText: 'jackdaw' }).click(); await pic(p, 'g-similar'); await back(p); ok('one step back leaves similar words', await p.inputValue('#words') === 'magpie faff jackdaw', await p.inputValue('#words'));
    await p.getByRole('button', { name: 'Clear', exact: true }).click(); await p.getByRole('button', { name: 'Undo' }).click(); ok('clearing can be undone', await p.inputValue('#words') === 'magpie faff jackdaw');
  },
  async links() {
    const p = await start('#/name/faff.page'); await p.waitForFunction(() => /Not for sale/.test(document.body.innerText)); ok('a link to a name looks it up', true); await wait(500); await back(p); ok('back from a linked name stays in Dibs', (await at(p)).startsWith('#/?'), await at(p));
    const go = async h => { await p.goto('about:blank'); await p.goto(B + h); await p.waitForSelector('#root main', { state: 'attached' }); await wait(300); };
    await go('#/four?kind=real&letters=z__y&ends=fun&match=1'); ok('four letters, filled in', (await at(p)) === '#/four?kind=real&letters=z__y&ends=fun&match=1' && await p.locator('input[aria-label^="Letter 4"]').inputValue() === 'y', await at(p));
    for (const [h, t] of [['#/shortlist', 'Nothing saved yet'], ['#/about', 'Premium names'], ['#/results?show=all&sort=short&price=10', 'No results yet'], ['#/similar/tinker', /Words like “tinker”/], ['#/endings', 'Cheap to keep']]) { await go(h); ok('opens ' + h, await has(p, t) && await at(p) === h, await at(p)); }
    await p.evaluate(() => { location.hash = '#/name/bodge.fun'; }); await wait(500); ok('a link typed into the address bar', await at(p) === '#/name/bodge.fun' && await has(p, '$41'), await at(p));
    await go('#/nonsense/x'); ok('a broken link opens the search', (await at(p)).startsWith('#/'), await at(p)); await go('#/name/<img src=x onerror=alert(1)>'); ok('a bad name is refused', !(await at(p)).includes('name'), await at(p));
  },
  async four() {
    const p = await start('#/four?kind=made&ends=link,fun', { limit: 550 }); await p.locator('input[aria-label^="Letter 1"]').click(); await p.keyboard.type('b'); ok('typing moves to the next box', await p.evaluate(() => document.activeElement.getAttribute('aria-label').startsWith('Letter 2'))); await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await pic(p, 'h-four');
    await p.click('#go'); await done(p); ok('300 names, 80 on the page', await has(p, 'Free 300') && (await names(p)).length === 80, (await names(p)).length); ok('Find more is offered', await p.innerText('#go') === 'Find more');
    await p.click('#go'); await wait(200); await done(p); ok('the limit is explained, and the rest isn’t sent to registries', await has(p, /Carry on after/) && await has(p, 'Free 500') && p.context().registry === 0, p.context().registry); await pic(p, 'i-limit');
  },
  async patterns() {
    const p = await start('#/?ends=link,fun'); await p.fill('#words', 'apple'); await p.getByRole('button', { name: 'starts with: apple*' }).click(); ok('a pattern from its button', await p.inputValue('#words') === 'apple*'); await p.waitForFunction(() => /names to try/.test(document.body.innerText) || /Check \d+/.test(document.querySelector('#go').innerText)); await wait(600); ok('and in the address', await at(p) === '#/?words=apple*&ends=link,fun', await at(p)); await pic(p, 'o-pattern');
    await p.click('#go'); await done(p); let a = p.context().asked; ok('apple* only makes names that start with apple', a.length > 100 && a.every(n => /^apple.+\./.test(n)) && a.includes('applesauce.link') && a.includes('applebox.link'), a.slice(0, 9)); await pic(p, 'p-pattern-results');
    const go = async (words, n) => { await p.goto('about:blank'); await p.goto(B + '#/?ends=link&words=' + encodeURIComponent(words)); await p.waitForSelector('#go:not([disabled])'); await wait(700); p.context().asked = []; await p.click('#go'); await wait(100); await done(p); return p.context().asked; };
    a = await go('*berry'); ok('*berry ends with berry, real words first', a.every(n => n.endsWith('berry.link')) && a.includes('strawberry.link') && a.includes('goberry.link'), a.slice(0, 9));
    a = await go('apple+pay'); ok('apple+pay has both words', a.length === 8 && a.includes('applepay.link') && a.includes('payapple.link') && a.includes('apple-pay.link'), a);
    a = await go('*x* magpie'); ok('*x* does both, beside a plain word', a.includes('magpie.link') && a.includes('xbox.link') && a.includes('myx.link'), a.slice(0, 9));
    a = await go('tinker bodge'); ok('taken names never reach Vercel', !a.some(n => n.startsWith('tinker')) && a.includes('bodge.link'), a); p.context().asked = []; await p.getByRole('button', { name: 'Search', exact: true }).click(); await p.click('#go'); await wait(150); await done(p); ok('a price asked for minutes ago isn’t asked for again', p.context().asked.length === 0, p.context().asked);
  },
  async shortlist() {
    const p = await start('#/shortlist', { saved: old }); ok('the old shortlist is still there', await has(p, 'magpie')); ok('and what it costs', await has(p, /costs about \$7 a year/)); await pic(p, 'j-shortlist');
    await p.getByRole('button', { name: /^Remove from shortlist/ }).click(); ok('removing it', await has(p, 'Nothing saved yet')); await p.getByRole('button', { name: 'Undo' }).click(); await p.getByRole('button', { name: 'Check again' }).click(); await p.waitForFunction(() => /\$9/.test(document.querySelector('#stars')?.innerText)); ok('undo, then a new price', true);
    await p.getByRole('button', { name: 'Share list' }).click(); await wait(200); ok('the list can be copied', (await p.evaluate(() => navigator.clipboard.readText())) === 'magpie.link (Free, $5, then $9 a year)', await p.evaluate(() => navigator.clipboard.readText()));
    await wait(400); await p.reload(); await wait(300); ok('kept after closing', await has(p, 'magpie')); await back(p); ok('back goes to the search', (await at(p)).startsWith('#/?'), await at(p));
  },
  async tablet() {
    const p = await start('#/?words=tinker,lolly,bodge,magpie&ends=link,fun', { view: [1000, 600], dark: true, slow: 400 }); await p.click('#go'); await wait(100); ok('can be stopped', await p.isVisible('#stop')); await done(p); ok('results beside the search', await p.isVisible('#words') && (await names(p)).length === 4, await names(p)); await pic(p, 'k-tablet');
    await p.locator('[data-name="bodge.fun"] .MuiListItemButton-root').click(); await wait(300); await pic(p, 'l-tablet-name'); await p.keyboard.press('Escape'); await wait(300); ok('Escape closes a name', (await at(p)).startsWith('#/?')); const b = await p.locator('#go').boundingBox(); ok('the button is on screen', b.y + b.height <= 600, b); ok('nothing is too wide', await fits(p));
    await p.click('#tolist'); await wait(200); await pic(p, 'm-tablet-list'); const s = await start('', { view: [320, 568] }); ok('a small phone fits', await fits(s)); await pic(s, 'n-small');
  },
  async offline() {
    const p = await start('', { sw: 'allow', saved: old }); await p.evaluate(() => navigator.serviceWorker.ready); await wait(1200); await p.context().setOffline(true); await p.goto('about:blank'); await p.goto(B + '#/similar/tinker'); await p.waitForSelector('#alike > *'); ok('opens offline, thesaurus and all', true); await p.goto('about:blank'); await p.goto(B + '#/?words=tinker&ends=link'); await p.click('#go'); await wait(200); ok('says it is offline', await has(p, /You’re offline/));
  }
};
await Promise.all(Object.entries(jobs).map(async ([n, f]) => { try { await f(); } catch (e) { bad++; console.log('FAIL ', n, e.message.split('\n').slice(0, 6).join(' ')); } }));
await br.close(); web.kill(); console.log(bad ? bad + ' failed' : 'All good'); process.exit(bad ? 1 : 0);
