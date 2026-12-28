// The fingerprint lock, with the browser's own pretend fingerprint reader.
// Run with: npm install && npm run e2e:lock   (set SHOTS to a folder to keep screenshots)
import { createRequire } from 'module';
import { fileURLToPath } from 'url'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.SHOTS || os.tmpdir();
const web = spawn('python3', ['-m', 'http.server', '8146', '-d', path.join(HERE, '../..')], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const B = 'http://localhost:8146/apps/pocket-notes/'; let bad = 0;
const ok = (w, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FAIL ', w, c ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch();
async function phone() {
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); c.setDefaultTimeout(8000); const p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERROR', e.message); });
  const s = await c.newCDPSession(p); await s.send('WebAuthn.enable'); const { authenticatorId } = await s.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  const finger = good => s.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified: good }); await p.goto(B); await p.waitForSelector('#add:not([disabled])'); await wait(200);
  return { p, s, authenticatorId, finger };
}
const locked = p => p.evaluate(() => document.body.classList.contains('locked'));
const menu = async (p, t) => { await p.locator('#more').tap(); await p.locator('#menu button', { hasText: 'Settings' }).tap(); await p.locator('#menu button', { hasText: t }).tap(); await wait(100); };
const setUp = async p => { await p.locator('#add').tap(); await p.keyboard.type('Top secret'); await wait(150); await p.locator('#back').tap(); await menu(p, 'Fingerprint lock: off'); await p.fill('#newPin', '12'); await p.locator('#locker button[type=submit]').tap(); ok('wants a proper PIN', /6 to 12/.test(await p.textContent('#lockerNote'))); await p.screenshot({ path: path.join(OUT, 'lock-setup.png') }); await p.fill('#newPin', '246810'); await p.locator('#locker button[type=submit]').tap(); await p.waitForFunction(() => /lock is on/.test(document.querySelector('#toast').textContent)); };
const away = (p, ms) => p.evaluate(async ms => { const see = v => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, now = Date.now; see('hidden'); const covered = getComputedStyle(document.querySelector('#list')).visibility; Date.now = () => now() + ms; see('visible'); await new Promise(r => setTimeout(r, 0)); Date.now = now; return covered; }, ms);

const TESTS = {
  async 'finger'() {
    const { p, finger } = await phone(); await setUp(p); await p.reload(); await p.waitForFunction(() => !document.body.classList.contains('locked') && document.querySelector('#list button')); ok('a good finger opens it', true);
    await finger(false); await p.reload(); await p.waitForFunction(() => /didn’t work/.test(document.querySelector('#lockNote').textContent)); ok('a wrong one does not', await locked(p)); await p.screenshot({ path: path.join(OUT, 'lock-shut.png') });
    ok('nothing shows behind it', await p.locator('#list button').first().isHidden() && await p.locator('#more').isHidden() && await p.locator('#add').isHidden()); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); ok('Escape does not open it', await locked(p) && await p.locator('#unlock').isVisible());
    ok('back would leave the app', await p.evaluate(() => pfBack.deep()) === false); await finger(true); await p.locator('#unlock').tap(); await p.waitForFunction(() => !document.body.classList.contains('locked')); ok('trying again opens it', await p.locator('#list button').first().isVisible());
  },
  async 'away'() {
    const { p, finger } = await phone(); await setUp(p); await finger(false); ok('covered while put away', await away(p, 5000) === 'hidden'); ok('a short time away is fine', !await locked(p) && await p.locator('#list button').first().isVisible());
    await p.locator('#more').tap(); await away(p, 61000); ok('a minute locks it', await locked(p)); ok('even with a menu open', await p.locator('#unlock').isVisible() && await p.locator('#menu button').first().isHidden()); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await wait(100); ok('and Escape stays out', await locked(p) && await p.locator('#unlock').isVisible());
    await wait(300); await finger(true); await p.locator('#unlock').tap(); await p.waitForFunction(() => !document.body.classList.contains('locked')); ok('opens again', await p.locator('#more').isVisible());
  },
  async 'spare PIN'() {
    const { p, s, authenticatorId } = await phone(); await setUp(p); await s.send('WebAuthn.clearCredentials', { authenticatorId }); await s.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified: false }); await p.goto(B + '?new=note'); await wait(300); ok('a shortcut waits for the lock', await locked(p) && !await p.evaluate(() => document.body.classList.contains('reading')));
    await p.locator('#usePin').tap(); const pin = async t => { await p.fill('#pinIn', t); await p.locator('#pinForm button[type=submit]').tap(); await p.waitForFunction(() => !/Checking/.test(document.querySelector('#lockNote')?.textContent)); };
    await pin('111111'); ok('a wrong PIN stays out', /isn’t the PIN/.test(await p.textContent('#lockNote')) && await locked(p)); await pin('246810'); await p.waitForFunction(() => !document.body.classList.contains('locked')); ok('the PIN opens it without the key', true); await wait(300); ok('then the shortcut goes on', await p.evaluate(() => document.body.classList.contains('reading')));
    await p.goto(B); await wait(300); await p.locator('#usePin').tap(); for (let i = 0; i < 5; i++) await pin('00000' + i); ok('five wrong ones have to wait', /Wait 30 seconds/.test(await p.textContent('#lockNote')), await p.textContent('#lockNote')); await pin('246810'); ok('even for the right one', await locked(p));
    await p.evaluate(() => localStorage.removeItem('pocket-notes-lock-tries')); await pin('246810'); await p.waitForFunction(() => !document.body.classList.contains('locked')); await menu(p, 'Fingerprint lock: on'); await p.locator('#askYes').tap(); await wait(200); ok('after the PIN it can be turned off', /lock is off/.test(await p.textContent('#toast')));
  },
  async 'off'() { const { p, finger } = await phone(); await setUp(p); await finger(false); await menu(p, 'Fingerprint lock: on'); await p.locator('#askYes').tap(); await p.waitForFunction(() => /still on/.test(document.querySelector('#toast').textContent)); ok('turning it off needs the finger', true); await finger(true); await menu(p, 'Fingerprint lock: on'); await p.locator('#askYes').tap(); await p.waitForFunction(() => /lock is off/.test(document.querySelector('#toast').textContent)); await finger(false); await p.reload(); await p.waitForSelector('#list button'); ok('stays off', !await locked(p)); }
};
await Promise.all(Object.entries(TESTS).map(async ([k, f]) => { try { await f(); } catch (e) { bad++; console.log('STOPPED', k, e.message.slice(0, 300), e.stack.split('\n').find(x => x.includes('lock.e2e'))); } }));
console.log(bad ? bad + ' failed' : 'ALL PASSED'); await br.close(); web.kill(); process.exit(bad ? 1 : 0);
