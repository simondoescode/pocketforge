// The opening screen: swiping between places, adding players, the rules, and starting a game.
// From the repo root: CHROME=/path/to/chrome node sources/rumpus-green/menu.e2e.mjs
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
process.argv[2] = '.'; process.argv[3] = '8132'; const { server } = await import('../pf-link/test/serve.mjs');
const { chromium } = createRequire(new URL('../pf-link/', import.meta.url))('playwright-core');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
const p = await (await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push('missing ' + r.url()); });
const open = async () => { await p.goto('http://localhost:8132/apps/rumpus-green/?debug'); await p.waitForFunction(() => document.body.dataset.at === 'home' && window.__r); }, name = () => p.textContent('#placeName'), rest = () => p.waitForFunction(() => document.getElementById('slide').className === '');
const swipe = async (from, to, steps = 6) => { await p.mouse.move(from, 150); await p.mouse.down(); await p.mouse.move(to, 150, { steps }); await p.mouse.up(); };
try {
  await open(); assert.equal(await name(), 'The Pier');
  await swipe(320, 60); await rest(); assert.equal(await name(), 'The Bakery');
  await swipe(60, 320); await rest(); await swipe(60, 320); await rest(); assert.equal(await name(), 'Surprise course'); assert.ok((await p.textContent('#placeBits')).length > 4); console.log('ok: swiping goes round the places, both ways');
  await p.mouse.move(200, 150); await p.mouse.down(); await p.mouse.move(150, 150, { steps: 20 }); await p.waitForTimeout(400); await p.mouse.up(); await rest(); assert.equal(await name(), 'Surprise course'); console.log('ok: a small drag springs back');
  await p.click('#nextPlace'); await rest(); assert.equal(await name(), 'The Pier'); await p.click('#dots button:nth-child(5)'); assert.equal(await name(), 'The Moon Base'); console.log('ok: arrows and dots');
  await p.click('#squad button:nth-child(3)'); await p.click('#joinBot'); assert.equal(await p.locator('#squad .in').count(), 3); await p.click('#squad button:nth-child(4)'); await p.evaluate(() => pfBack.go()); assert.ok(!(await p.isVisible('#join'))); assert.equal(await p.locator('#squad .in').count(), 3); console.log('ok: a plus adds a player, and back closes the question');
  await p.click('#squad button:nth-child(3)'); assert.ok(await p.isVisible('#people')); assert.ok(!(await p.isVisible('#rules'))); await p.click('#setupBack');
  await p.click('#goRules'); assert.ok(!(await p.isVisible('#people'))); await p.click('#modes button:nth-child(3)'); await p.click('#courses button:nth-child(6)'); await p.click('#setupBack'); assert.equal(await name(), 'Dino Valley'); assert.match(await p.textContent('#rulesSmall'), /Race/); console.log('ok: the rules and course cards');
  await open(); assert.equal(await name(), 'Dino Valley'); await p.click('#goHere'); await p.waitForFunction(() => document.body.dataset.at === 'play' && __r.hole.C.course === 5 && __r.game.players.length === 3 && __r.hole.S.opts.mode === 'race'); console.log('ok: one tap starts with the last settings');
  await open(); await p.click('#squad button:nth-child(4)'); await p.click('#joinPhone'); await p.waitForSelector('#pair-show:not([hidden])', { timeout: 8000 }); console.log('ok: a friend with a phone gets the code to scan');
  assert.deepEqual(errors, []); console.log('all ok');
} finally { await b.close(); server.close(); }
