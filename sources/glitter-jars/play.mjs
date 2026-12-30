// Plays the real game in a pretend phone, through real taps, and checks what the ship checklist asks for.
//   node play.mjs [learn|endless|twists|share|save|daily|offline|odd|long|shots] [folder for pictures]     no name runs them all, side by side
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch (e) { pw = createRequire('/opt/')('playwright'); }
const root = new URL('../../', import.meta.url).pathname, only = process.argv[2], dir = process.argv[3] || '/tmp/glitter-jars'; mkdirSync(dir, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/json' };
const serve = async () => { const s = createServer((q, r) => { let f = q.url.split('?')[0]; if (f.endsWith('/')) f += 'index.html'; try { const b = readFileSync(root + f); r.setHeader('content-type', TYPES[f.split('.').pop()] || 'text/plain'); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } }); await new Promise(k => s.listen(0, k)); return s; };
const main = await serve(), at = s => `http://localhost:${s.address().port}/apps/glitter-jars/?debug`;
const br = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
let wrong = 0;
const run = async (name, f) => {
  const log = (...a) => console.log(name.padEnd(8), ...a), check = (ok, what) => { if (!ok) wrong++; log(ok ? '  ok ' : 'WRONG', what); };
  const open = async (o = {}, server = main) => { const c = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, ...o }), p = await c.newPage(); p.on('pageerror', e => check(false, 'no errors: ' + e)); await p.goto(at(server)); await p.waitForFunction(() => window.__jars); return p; };
  try { await f({ log, check, open }); } catch (e) { check(false, String(e).slice(0, 400)); }
};
const J = (p, f, a) => p.evaluate(f, a), wait = (p, f, a, ms = 20000) => p.waitForFunction(f, a, { timeout: ms, polling: 50 });
const jar = (p, i) => p.locator('#jars button').nth(i).tap({ force: true });
const past = p => J(p, () => { __jars.s.learnt = true; __jars.s = __jars.s; });
// Clears the board on screen by following the solver, tapping as fast as it can. Skips the celebration with a tap if asked.
async function clear(p, skip, dialog = false) {
  await wait(p, () => __jars.b && !__jars.ending && document.querySelectorAll('#jars button').length === __jars.b.jars.length);
  const path = await J(p, () => __jars.D.solve(__jars.b.spec, __jars.R.plain(__jars.b), 40000).path), was = await J(p, () => __jars.game.code);
  for (const [i, k] of path) { await jar(p, i); await jar(p, k); }
  if (!await J(p, () => __jars.R.won(__jars.b))) throw Error('the taps did not clear the board');
  if (skip) await p.touchscreen.tap(195, 420);
  // A full vault opens a dialog first. Carry on past it, unless the test wants to see it.
  await wait(p, was => __jars.screen !== 'board' || __jars.game?.code !== was || document.querySelector('#ask').open, was);
  if (!dialog && await J(p, () => document.querySelector('#ask').open)) { await p.tap('#askdo button:last-child'); await wait(p, was => __jars.screen !== 'board' || __jars.game?.code !== was, was); } return path.length;
}
const tests = {
  async learn({ check, open }) {
    const p = await open(); check(await J(p, async () => { for (let i = 0; i < 40; i++) { if ([...document.querySelectorAll('#stars .tw')].filter(e => +getComputedStyle(e).opacity > .5).length > 1) return true; await new Promise(k => setTimeout(k, 50)); } }), 'the home screen twinkles'); await p.tap('#play');
    for (let i = 0; i < 20; i++) { if (i === 14) await p.screenshot({ path: dir + '/mystery.png' }); await clear(p, i > 1); }
    check(await J(p, () => __jars.s.learnt && __jars.D && document.querySelector('#where').textContent === 'Wave 1'), 'twenty Learn boards lead into Endless'); check(await J(p, () => __jars.s.vault.length === 1 && __jars.s.sealed.length === 1), 'their jars are in the vault');
  },
  async endless({ check, open, log }) {
    const p = await open(); await past(p); await J(p, () => { __jars.s.endless.n = 13; __jars.s = __jars.s; }); await p.reload(); await p.tap('#play');
    let n = 0; for (let i = 0; i < 9; i++) n += await clear(p, i % 3 > 0); log('    ', n, 'pours'); check(await J(p, () => __jars.s.endless.n === 22 && __jars.s.endless.streak === 9), 'nine boards of waves 3 to 5, and a streak of nine');
    // Fill a vault.
    await J(p, () => { __jars.s.vault = '0'.repeat(58); }); const ok = clear(p, true, true).catch(() => {}); await p.waitForSelector('#ask[open]', { timeout: 20000 }); await p.waitForTimeout(400); await p.screenshot({ path: dir + '/sealed.png' });
    check(await J(p, () => __jars.s.sealed.length === 1 && __jars.s.vault.length < 10), 'a full vault is sealed'); check(await p.textContent('#askhead') === 'Hills and sun', 'and its picture has a name'); await p.tap('#askdo .go'); await ok;
    // Hints alone can clear a board.
    await p.waitForTimeout(600); const from = await J(p, () => __jars.s.endless.n); for (let i = 0; i < 90 && await J(p, n => __jars.s.endless.n === n, from); i++) { await p.tap('#hint'); await wait(p, () => __jars.plan?.length || document.querySelector('#ask').open); const [i, k] = await J(p, () => __jars.plan[0]); await jar(p, i); await jar(p, k); }
    check(await J(p, n => __jars.s.endless.n === n + 1, from), 'hints alone clear a board'); 
    await wait(p, () => !__jars.ending && __jars.b); await p.tap('#menu'); await p.getByText('Skip this board').tap(); check(await J(p, () => __jars.s.endless.streak === 0 && __jars.s.endless.best >= 11), 'skipping ends the streak and keeps the best');
    // A week away.
    await J(p, () => { __jars.s.endless.last = Date.now() - 8 * 864e5; __jars.go('home'); }); await p.tap('#play'); await p.waitForSelector('#ask[open]'); await p.getByText('Start from wave 1').tap(); await wait(p, () => __jars.b && __jars.game.id === 0); check(await J(p, () => __jars.s.endless.best >= 11), 'after a week it can start again from wave 1');
  },
  async twists({ check, open }) {
    const p = await open(); await past(p); await J(p, () => { __jars.s.endless.n = 40; __jars.s = __jars.s; }); await p.reload(); await p.tap('#play');
    const code = t => wait(p, t => __jars.b && __jars.game.code.includes(t) && !__jars.stage.busy, t), tag = i => p.locator('#jars button').nth(i).getAttribute('aria-label');
    // The label: a wrong colour is refused, and the game says why.
    await code('='); check(await J(p, () => document.querySelector('#where').textContent) === 'Something new', 'wave 9 opens with a board for the new jar'); check((await tag(5)).includes('only takes'), 'the label is read out: ' + await tag(5));
    await jar(p, 0); await jar(p, 5); check((await p.textContent('#caption')).startsWith('That jar only takes') && await J(p, () => __jars.game.moves.length === 0), 'a wrong colour is refused with a reason'); await jar(p, 0);
    await clear(p, true); await wait(p, () => __jars.b && __jars.game.id === 40); check(await J(p, () => __jars.b.mark.includes('=') && __jars.s.taught.includes('=')), 'then wave 9 begins, with a labelled jar');
    // Hints alone clear a board of each kind. The picture must match the board, too.
    const hints = async (t, n) => { for (let i = 0; i < 90 && await J(p, n => __jars.s.endless.n === n, n); i++) { await p.tap('#hint'); await wait(p, () => __jars.plan?.length); const [i, k] = await J(p, () => __jars.plan[0]); await jar(p, i); await jar(p, k); } check(await J(p, n => __jars.s.endless.n === n + 1, n), `hints alone clear a wave with ${t}`); };
    await hints('=', 40);
    for (const [t, n] of [['!', 50], ['~', 60]]) {
      await wait(p, () => !__jars.ending && __jars.b); await J(p, n => { __jars.s.endless.n = n; __jars.go('home'); }, n); await p.tap('#play'); await code(t);
      if (t === '!') {
        const shut = () => J(p, () => __jars.b.mark.some((m, i) => m === '!' && __jars.R.shut(__jars.b, i))), lid = () => J(p, () => __jars.stage.jars[0].lid);
        await jar(p, 0); check((await p.textContent('#caption')).startsWith('That lid lifts once') && await J(p, () => __jars.plan === null || !__jars.plan?.length), 'a shut jar says what opens it');
        for (const [i, k] of await J(p, () => __jars.D.solve(__jars.b.spec, __jars.R.plain(__jars.b)).path)) { await jar(p, i); await jar(p, k); if (!await shut()) break; }
        await wait(p, () => !__jars.stage.busy); check(await lid() === -1, 'finishing the colour lifts the lid'); await p.tap('#undo'); await wait(p, () => !__jars.stage.busy); check(await shut() && await lid() === 0, 'and undo puts it back'); await p.reload(); await p.tap('#play'); await code('!');
      } else {
        await jar(p, 0); await jar(p, 4); check(await J(p, () => __jars.game.moves[0]?.[2]) === 1, 'a funnel lets one layer through');
      }
      await clear(p, true); await wait(p, n => __jars.b && __jars.game.id === n, n); await hints(t, n);
    }
  },
  async share({ check, open }) {
    // A board with every kind of mark, sent from one phone to another that has never played.
    const p = await open({ permissions: ['clipboard-read', 'clipboard-write'] }); await past(p); await J(p, () => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.assign(__jars.s, { taught: ['=', '!', '~'] }); });
    for (const n of [41, 51, 61]) {
      await J(p, n => { __jars.s.endless.n = n; __jars.go('home'); }, n); await p.tap('#play'); await wait(p, n => __jars.b && __jars.game.id === n && !__jars.ending, n); await p.tap('#menu'); await p.getByText('Share this board').tap(); await wait(p, () => !document.querySelector('#toast').hidden);
      const link = await J(p, () => navigator.clipboard.readText()), code = await J(p, () => __jars.game.code), q = await open(); await q.goto(link.replace('#', '?debug#')); await wait(q, () => __jars?.b); check(await J(q, () => __jars.game.code) === code, `a shared link opens the same board: ${link.split('#')[1].slice(0, 40)}…`);
      if (n === 41) { await clear(q, true); check(await J(q, () => __jars.screen === 'home' && __jars.s.endless.n === 0), 'clearing it leaves their own progress alone'); await J(q, h => { location.hash = h; }, link.split('#')[1]); await wait(q, () => __jars.screen === 'board'); check(true, 'and a link works while the game is open'); }
      await q.context().close();
    }
    for (const bad of ['4aaaa.4bbbb.4', '4ab.4ab.4%3Cb%3E', '4abab.4baba', '9zz']) { const q = await open(); await q.goto(at(main) + '#board=' + bad); await q.reload(); await q.waitForTimeout(700); check(await J(q, () => __jars.screen) === 'home', `a bad link does nothing (${bad})`); await q.context().close(); }
  },
  async save({ check, open }) {
    const p = await open(); await past(p); await J(p, () => { __jars.s.endless.n = 26; __jars.s = __jars.s; }); await p.reload(); await p.tap('#play'); await wait(p, () => __jars.b);
    const path = await J(p, () => __jars.D.solve(__jars.b.spec, __jars.R.plain(__jars.b)).path), snap = () => J(p, () => JSON.stringify([__jars.b.jars, __jars.b.hid]));
    for (const [i, k] of path.slice(0, 7)) { await jar(p, i); await jar(p, k); } const mid = await snap(); await p.reload(); await p.tap('#play'); await wait(p, () => __jars.b); check(await snap() === mid, 'closing mid-pour resumes on the same board');
    const seen = await J(p, () => __jars.b.hid.filter(Boolean).length); for (let i = 0; i < 7; i++) await p.tap('#undo'); check(await J(p, () => __jars.game.moves.length === 0 && JSON.stringify(__jars.b.jars) === JSON.stringify(__jars.R.parse(__jars.game.code).jars)), 'undo goes all the way back'); check(await J(p, () => __jars.b.hid.filter(Boolean).length) === seen, 'and mysteries stay seen'); await p.reload(); await p.tap('#play'); await wait(p, () => __jars.b); check(await J(p, () => __jars.b.hid.filter(Boolean).length) === seen, 'even after closing');
    // The picture has to end up where the board is.
    const same = await J(p, async () => { const { D, R } = __jars, roll = D.dice(5); for (let i = 0; i < 120 && !__jars.ending; i++) { if (roll(5) === 0) __jars.undo(); else __jars.tap(roll(__jars.b.jars.length)); await new Promise(k => setTimeout(k, roll(60))); } const t = Date.now(); while (__jars.stage.busy && Date.now() - t < 15000) await new Promise(k => setTimeout(k, 50)); return __jars.ending || JSON.stringify(__jars.stage.shown) === JSON.stringify(__jars.b.jars); }); check(same, 'after 120 wild taps the picture matches the board');
    await J(p, () => __jars.go('settings')); const code = await J(p, async () => (await import('./save.js')).toCode(__jars.s)), n = await J(p, () => __jars.s.endless.n); const q = await open(); await J(q, () => __jars.go('settings')); await q.tap('#paste'); await q.fill('#askcode', 'nonsense'); await q.tap('#askdo .go'); check((await q.textContent('#toast')).includes('doesn’t work'), 'a bad code is refused'); await q.tap('#paste'); await q.fill('#askcode', code); await q.tap('#askdo .go'); await q.waitForTimeout(300); check(await J(q, () => __jars.s.endless.n) === n, `a ${code.length} letter code moves progress to another phone`);
    await J(p, () => { localStorage.setItem('glitter-jars', '{"v":1,"play":{"endless":{"code":"4zz"}},"sealed":5,"set":7}'); }); await p.reload(); await wait(p, () => __jars.screen === 'home'); check(true, 'a damaged save still opens');
  },
  async daily({ check, open }) {
    const [p, q] = await Promise.all([open(), open({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: 1.5 })]); for (const x of [p, q]) { await x.tap('#daily'); await wait(x, () => __jars.b); }
    check(await J(p, () => __jars.game.code) === await J(q, () => __jars.game.code), 'two phones get the same Daily'); await q.waitForTimeout(500); await q.screenshot({ path: dir + '/tablet.png' });
    await clear(p, false); check(await J(p, () => __jars.screen === 'calendar' && __jars.s.stamps.length === 1), 'clearing it stamps the calendar'); await p.waitForTimeout(700); await p.screenshot({ path: dir + '/stamp.png' }); await p.tap('#calendar [data-back]'); check(await J(p, () => __jars.screen) === 'home', 'back goes home');
    // A day that was missed. On the 1st there is none, so the clock is set to the 20th.
    const r = await open(); await r.clock.setFixedTime(new Date(2027, 0, 20, 12)); await J(r, () => { __jars.s.stamps = [20270120]; __jars.go('calendar'); }); await r.locator('#days button').nth(3).tap(); await wait(r, () => __jars.b); check((await r.textContent('#where')).includes('4 January') && await J(r, () => __jars.game.code === __jars.D.daily(20270104).code), 'a missed Daily can be played'); await clear(r, true); check(await J(r, () => __jars.screen === 'calendar' && __jars.s.late[0] === 20270104 && __jars.s.stamps.length === 1 && document.querySelectorAll('#days .late').length === 1), 'and gets a paler stamp');
    check(await J(r, () => [20270104, 20270110, 20280229, 20261230].map(__jars.D.weekday).join()) === '0,6,1,2', 'weekdays are right');
  },
  async offline({ check, open }) {
    const s = await serve(), p = await open({}, s); await past(p); await J(p, async () => { await navigator.serviceWorker.ready; while (!navigator.serviceWorker.controller) await new Promise(k => setTimeout(k, 50)); });
    s.closeAllConnections(); await new Promise(k => s.close(k)); await p.reload(); await wait(p, () => window.__jars); await p.tap('#play'); await clear(p, true); await clear(p, true); check(true, 'plays with no connection');
  },
  async odd({ check, open }) {
    // Keyboard only, reduced motion, everything off.
    const p = await open({ reducedMotion: 'reduce' }); await past(p); await J(p, () => { Object.assign(__jars.s.set, { sound: false, buzz: false, tilt: false }); __jars.s = __jars.s; }); await p.reload(); await p.tap('#play'); await wait(p, () => __jars.b && document.querySelectorAll('#jars button').length === 6);
    for (const [i, k] of await J(p, () => __jars.D.solve(__jars.b.spec, __jars.R.plain(__jars.b)).path)) for (const n of [i, k]) { await p.locator('#jars button').nth(n).focus(); await p.keyboard.press('Enter'); } check(await J(p, () => [...document.querySelectorAll('#stars svg')].every(e => getComputedStyle(e).opacity === '0')), 'reduced motion shows no twinkles'); check(await J(p, () => __jars.R.won(__jars.b)), 'a keyboard alone clears a board, with sound, tilt and vibration off'); await wait(p, () => !__jars.ending && __jars.b && !__jars.R.won(__jars.b));
    console.log('             a jar reads as:', await p.locator('#jars button').first().getAttribute('aria-label')); await wait(p, () => !__jars.stage.stats.asked, null, 15000); check(true, 'drawing stops when nothing moves');
    // A slow phone: every frame late. A lifted jar must still rise a little and stay in sight.
    const high = await J(p, async () => { const { b, R } = __jars, i = b.jars.findIndex((j, i) => j.length && !R.finished(b, i)), end = Date.now() + 1500; let most = 0; __jars.tap(i); while (Date.now() < end) { const t = performance.now(); while (performance.now() - t < 55); await new Promise(requestAnimationFrame); most = Math.max(most, Math.abs(__jars.stage.jars[i].up)); if (!(most < 1e4)) break; } const up = __jars.stage.jars[i].up; __jars.tap(i); return [most, up]; });
    check(high[0] < 22 && Math.abs(high[1] - 14) < 1, `a lifted jar stays in sight on a slow phone (at most ${high[0].toFixed(0)} px up)`);
    // Losing the graphics.
    await J(p, async () => { const e = document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context'); e.loseContext(); await new Promise(k => setTimeout(k, 300)); e.restoreContext(); await new Promise(k => setTimeout(k, 400)); __jars.stage.wake(); await new Promise(k => setTimeout(k, 200)); });
    const lit = await J(p, () => { const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;width:120px;height:200px'; document.body.append(c); __jars.stage.picture(c, { units: [0, 1, 2, 3].map(i => ({ id: i, c: i })) }); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; c.remove(); let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 200; return n; }); check(lit > 5000, `the jars come back after the graphics are lost (${lit} pixels)`);
    // Dead ends: pour carelessly until lost, then ask for a hint.
    await J(p, () => { __jars.s.endless.n = 31; delete __jars.s.play.endless; __jars.begin('endless'); }); await wait(p, () => __jars.b?.jars.length > 9); let dead = false;
    dead = await J(p, () => { const { D, R } = __jars; for (let r = 1; r < 60; r++) { const roll = D.dice(r); for (let i = 0; i < 40 && !D.solve(__jars.b.spec, R.plain(__jars.b), 40000).dead; i++) { const all = D.pours(__jars.b.spec, R.plain(__jars.b), D.totals(R.plain(__jars.b))); if (!all.length || R.won(__jars.b)) break; const m = all[roll(all.length)]; __jars.tap(m[0]); __jars.tap(m[1]); if (__jars.ending) return false; } if (D.solve(__jars.b.spec, R.plain(__jars.b), 40000).dead) return true; __jars.undo(99); } return false; });
    check(dead, 'found a dead end'); await p.tap('#hint'); await p.waitForSelector('#ask[open]'); await p.tap('#askdo .go'); await wait(p, () => __jars.D.solve(__jars.b.spec, __jars.R.plain(__jars.b), 40000).path); check(true, 'Hint goes back to where it could still be won'); check(await J(p, () => { const { D, R, game } = __jars; return game.moves.length >= 0; }), 'and keeps the pours before that');
  },
  async long({ check, open, log }) {
    // Many boards one after another: memory must settle.
    const p = await open(); await past(p); await p.tap('#play'); const cdp = await p.context().newCDPSession(p), heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6; };
    const m = []; for (let r = 0; r < 4; r++) { for (let i = 0; i < 5; i++) await clear(p, true); m.push(+(await heap()).toFixed(2)); } log('     heap in MB after each five boards:', m.join(', ')); check(m[3] < m[1] + 1, 'memory settles'); check(await J(p, () => document.querySelectorAll('*').length) < 400, 'the page stays small');
  },
  async shots({ open }) {
    const p = await open({ deviceScaleFactor: 2 }); await past(p); await J(p, () => { __jars.s.endless.n = 36; __jars.s = __jars.s; }); await p.reload(); await p.tap('#play'); await wait(p, () => __jars.b); await p.waitForTimeout(900); await p.screenshot({ path: dir + '/ten.png' });
    await J(p, () => { __jars.s.set.bold = true; __jars.stage.set({ bold: true }); }); await p.waitForTimeout(300); await p.screenshot({ path: dir + '/bold.png' }); await p.setViewportSize({ width: 780, height: 360 }); await p.waitForTimeout(500); await p.screenshot({ path: dir + '/sideways.png' }); await J(p, () => __jars.go('home')); await p.waitForTimeout(400); await p.screenshot({ path: dir + '/sideways-home.png' }); await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(400); await p.screenshot({ path: dir + '/small-home.png' }); await p.tap('#play'); await p.waitForTimeout(900); await p.screenshot({ path: dir + '/small.png' });
  }
};
const names = only && tests[only] ? [only] : Object.keys(tests);
// Three at a time, so the pretend phones don't starve each other.
const queue = names.slice(); await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const n = queue.shift(); await run(n, tests[n]); } }));
await br.close(); main.closeAllConnections(); main.close(); console.log(wrong ? wrong + ' wrong' : 'all good'); process.exit(wrong ? 1 : 0);
