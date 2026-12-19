// Browser tests: real WebRTC between rooms in headless Chrome, plus the tab transport.
// Run: node test/browser.test.mjs   (needs playwright-core and Chrome; set CHROME=/path if needed)
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { server } from './serve.mjs';

const PORT = 8123;
const URL = `http://localhost:${PORT}/test/harness.html`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: (process.env.MDNS ? [] : ['--disable-features=WebRtcHideLocalIpsWithMdns'])
});
let passed = 0;
const test = async (name, fn) => { await fn(); passed++; console.log('ok', name); };

try {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('  [page]', m.text()); });
  await page.goto(URL); await page.waitForFunction(() => window.ready);

  await test('host and guest pair over WebRTC using compact codes', async () => {
    const r = await page.evaluate(async () => {
      const wait = (em, ev) => new Promise(res => em.once(ev, (...a) => res(a)));
      const host = PfLink.host({ game: 'test', build: 'b1', name: 'Host' });
      const inv = await host.invite();
      const a = PfLink.guest({ game: 'test', build: 'b1', name: 'Ann' });
      const ans = await a.answer(inv.qr);                 // guest scanned the host's QR
      const req = wait(host, 'request');
      const paired = wait(a, 'paired');
      await inv.accept(ans.text);                        // host pasted the guest's copy code
      const [request] = await req; const [emojiA] = await paired;
      const welcomed = wait(a, 'welcome');
      request.admit();
      const [w] = await welcomed;
      Object.assign(window, { host, a });
      return { qrLen: inv.qr.length, ansLen: ans.qr.length, cands: inv.candidates, hostEmoji: request.emoji, emojiA, seat: w.seat, roster: host.roster().length };
    });
    console.log('   invite QR chars', r.qrLen, '| reply QR chars', r.ansLen, '| candidates', r.cands, '| emoji', r.emojiA);
    assert.equal(r.hostEmoji, r.emojiA);
    assert.equal(r.seat, 1);
    assert.equal(r.roster, 2);
    assert.ok(r.qrLen < 260 && r.ansLen < 260);
  });

  await test('messages, big gzipped messages and fast packets flow both ways', async () => {
    const r = await page.evaluate(async () => {
      const wait = (em, ev) => new Promise(res => em.once(ev, (...a) => res(a)));
      const got1 = wait(host, 'message'); a.send(0, { hello: 'host' });
      const [from1, m1] = await got1;
      const big = { blob: Array.from({ length: 6000 }, (_, i) => ({ i, s: 'cell-' + (i % 50) })) };
      const got2 = wait(a, 'message'); host.broadcast(big);
      const [, m2] = await got2;
      const order = []; const done = new Promise(res => a.on('message', (f, m) => { order.push(m.n); if (order.length === 3) res(); }));
      host.send(1, { n: 1 }); host.broadcast({ n: 2, pad: 'x'.repeat(5000) }); host.send(1, { n: 3 });
      await done;
      const got3 = wait(host, 'fast'); a.sendFast(0, new Uint8Array([7, 8, 9]));
      const [f3, d3] = await got3;
      const got4 = wait(a, 'fast'); host.broadcastFast({ x: 0.5 });
      const [, d4] = await got4;
      return { from1, m1, bigOk: JSON.stringify(m2) === JSON.stringify(big), bigLen: JSON.stringify(big).length, order, f3, d3: [...new Uint8Array(d3)], d4 };
    });
    assert.equal(r.from1, 1); assert.deepEqual(r.m1, { hello: 'host' });
    assert.ok(r.bigOk, 'big message intact'); console.log('   big message', r.bigLen, 'bytes arrived intact');
    assert.deepEqual(r.order, [1, 2, 3], 'order kept across compressed and plain messages');
    assert.equal(r.f3, 1); assert.deepEqual(r.d3, [7, 8, 9]); assert.deepEqual(r.d4, { x: 0.5 });
  });

  await test('a third phone joins and guests link directly (mesh)', async () => {
    const r = await page.evaluate(async () => {
      const wait = (em, ev) => new Promise(res => em.once(ev, (...a) => res(a)));
      host.autoAdmit = true;
      const inv = await host.invite();
      const b = PfLink.guest({ game: 'test', build: 'b1', name: 'Bo' });
      const ans = await b.answer(inv.text);
      const meshA = wait(a, 'mesh'); const meshB = wait(b, 'mesh');
      await inv.accept(ans.qr);
      const [[pa, okA], [pb, okB]] = await Promise.all([meshA, meshB]);
      window.b = b;
      const got = wait(b, 'message'); a.send(2, { direct: true });
      const [from, m] = await got;
      const gf = wait(a, 'fast'); b.broadcastFast(new Uint8Array([1]));
      const [ff] = await gf;
      return { pa, okA, pb, okB, from, m, aLinks: [...a.links.keys()].sort(), ff };
    });
    assert.deepEqual([r.pa, r.okA, r.pb, r.okB], [2, true, 1, true]);
    assert.deepEqual(r.aLinks, [0, 2]);
    assert.equal(r.from, 1); assert.equal(r.ff, 2);
  });

  await test('commit-reveal verifies honest secrets and catches a changed one', async () => {
    const r = await page.evaluate(async () => {
      const reveals = [];
      const done = new Promise(res => b.on('reveal', (f, k, s, ok) => { reveals.push({ f, k, s, ok }); if (reveals.length === 2) res(); }));
      await a.commit('dice', [3, 3, 5]);
      a.reveal('dice');
      await a.commit('fleet', { sub: [2, 4] });
      a._mine.get('fleet').secret = { sub: [9, 9] };   // cheat: change it after committing
      a.reveal('fleet');
      await done;
      return reveals;
    });
    assert.deepEqual(r.map(x => [x.k, x.ok]), [['dice', true], ['fleet', false]]);
  });

  await test('host drops: first guest takes over with the latest state', async () => {
    const r = await page.evaluate(async () => {
      const wait = (em, ev) => new Promise(res => em.once(ev, (...a) => res(a)));
      host.setState({ round: 4, scores: [1, 2, 3] });
      await new Promise(res => setTimeout(res, 300));
      const ha = wait(a, 'host-changed'), hb = wait(b, 'host-changed');
      host._timers.forEach(clearInterval); host.closed = true;
      for (const l of host.links.values()) l.close();          // the host phone vanishes
      const [[na], [nb]] = await Promise.all([ha, hb]);
      const got = wait(a, 'message'); b.send(1, 'still here');
      const [from, m] = await got;
      // The new host can let another phone in.
      a.autoAdmit = true;
      const inv = await a.invite();
      const c = PfLink.guest({ game: 'test', build: 'b1', name: 'Cy' });
      const ans = await c.answer(inv.qr);
      const w = wait(c, 'welcome'); const meshC = wait(c, 'mesh');
      await inv.accept(ans.qr);
      const [welcome] = await w; const [meshPeer, meshOk] = await meshC;
      return { na, nb, aHost: a.isHost, stateA: a.state, stateB: b.state, from, m, cSeat: welcome.seat, cState: welcome.state, meshPeer, meshOk };
    });
    assert.equal(r.na, 1); assert.equal(r.nb, 1); assert.ok(r.aHost);
    assert.deepEqual(r.stateA, { round: 4, scores: [1, 2, 3] });
    assert.deepEqual(r.stateB, r.stateA);
    assert.equal(r.from, 2); assert.equal(r.m, 'still here');
    assert.equal(r.cSeat, 3); assert.deepEqual(r.cState, r.stateA);
    assert.deepEqual([r.meshPeer, r.meshOk], [2, true]);
  });

  await test('cancelling a used invite keeps the guest connected', async () => {
    const r = await page.evaluate(async () => {
      const host = PfLink.host({ game: 'test', build: 'b1', autoAdmit: true });
      const inv = await host.invite();
      const g = PfLink.guest({ game: 'test', build: 'b1' });
      const ans = await g.answer(inv.qr);
      const w = new Promise(res => g.once('welcome', res));
      await inv.accept(ans.qr); await w;
      inv.cancel();                                    // e.g. the lobby making the next invite
      await new Promise(res => setTimeout(res, 300));
      const got = new Promise(res => host.once('message', (f, m) => res(m)));
      g.send(0, 'still here');
      return { links: host.links.size, msg: await got };
    });
    assert.equal(r.links, 1); assert.equal(r.msg, 'still here');
  });

  await test('a phone on a different build is turned away', async () => {
    const r = await page.evaluate(async () => {
      const host = PfLink.host({ game: 'test', build: 'b1', autoAdmit: true });
      const inv = await host.invite();
      const g = PfLink.guest({ game: 'test', build: 'b2' });
      const ans = await g.answer(inv.qr);
      const rej = new Promise(res => g.once('rejected', res));
      await inv.accept(ans.qr);
      return await rej;
    });
    assert.equal(r, 'version');
  });

  await test('two tabs pair with the local transport (testing mode)', async () => {
    const p1 = await ctx.newPage(), p2 = await ctx.newPage();
    for (const p of [p1, p2]) { await p.goto(URL); await p.waitForFunction(() => window.ready); }
    const code = await p1.evaluate(async () => {
      window.host = PfLink.host({ game: 'test', build: 'b1', transport: 'local', autoAdmit: true });
      window.inv = await host.invite();
      window.got = new Promise(res => host.once('message', (f, m) => res([f, m])));
      return inv.text;
    });
    const reply = await p2.evaluate(async code => {
      window.g = PfLink.guest({ game: 'test', build: 'b1', name: 'Tab' });
      window.w = new Promise(res => g.once('welcome', res));
      return (await g.answer(code)).text;
    }, code);
    await p1.evaluate(c => inv.accept(c), reply);
    const seat = await p2.evaluate(async () => { const w2 = await w; g.send(0, { via: 'tab' }); return w2.seat; });
    const got = await p1.evaluate(() => got);
    assert.equal(seat, 1); assert.deepEqual(got, [1, { via: 'tab' }]);
  });

  console.log(`\n${passed} browser tests passed`);
} finally {
  await browser.close(); server.close();
}
