// Node tests for the pairing-code codec. Run: node test/codec.test.mjs
import assert from 'node:assert/strict';
import { b45enc, b45dec, b32enc, b32dec, parseSdp, packSignal, unpackSignal, buildSdp, decodeCode, emojiCode } from '../pf-link.js';

let n = 0;
const test = (name, fn) => Promise.resolve(fn()).then(() => { n++; console.log('ok', name); });

const SDP = [
  'v=0', 'o=- 123 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  'a=candidate:1 1 udp 2113937151 3f2b1c9e-8d4a-4b2e-9f01-a1b2c3d4e5f6.local 54321 typ host generation 0 network-cost 999',
  'a=candidate:2 1 udp 2113937151 192.168.1.23 50000 typ host generation 0',
  'a=candidate:3 1 udp 2113939711 fe80::1c2b:3aff:fe4d:5e6f 50001 typ host generation 0',
  'a=candidate:4 1 tcp 1518280447 192.168.1.23 9 typ host tcptype active',
  'a=candidate:5 1 udp 1677729535 81.2.3.4 61000 typ srflx raddr 0.0.0.0 rport 0',
  'a=ice-ufrag:Ab3x', 'a=ice-pwd:0123456789abcdefghijKLMN', 'a=ice-options:trickle',
  'a=fingerprint:sha-256 ' + Array.from({ length: 32 }, (_, i) => (i * 7 + 3).toString(16).padStart(2, '0').toUpperCase()).join(':'),
  'a=setup:actpass', 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''
].join('\r\n');

await test('base45 round trips random bytes', () => {
  for (let len = 0; len < 300; len += 7) {
    const b = Uint8Array.from({ length: len }, () => Math.floor(Math.random() * 256));
    assert.deepEqual(b45dec(b45enc(b)), b);
  }
  assert.equal(b45enc(new TextEncoder().encode('AB')), 'BB8'); // RFC 9285 example
});

await test('parseSdp keeps udp host candidates only, IPv4 and mDNS first', () => {
  const s = parseSdp(SDP);
  assert.equal(s.ufrag, 'Ab3x');
  assert.equal(s.pwd, '0123456789abcdefghijKLMN');
  assert.equal(s.fp.length, 32);
  assert.deepEqual(s.cands.map(c => c.kind), [2, 0, 1]);
});

await test('pack, unpack and rebuild keep every field', () => {
  const s = parseSdp(SDP);
  const bytes = packSignal({ ...s, role: 0, tag: 0xdeadbeef });
  const u = unpackSignal(bytes);
  assert.equal(u.tag, 0xdeadbeef);
  assert.equal(u.role, 0);
  assert.equal(u.setup, 'actpass');
  assert.deepEqual(u.fp, s.fp);
  assert.deepEqual(u.cands.map(c => [c.addr, c.port]), [
    ['3f2b1c9e-8d4a-4b2e-9f01-a1b2c3d4e5f6.local', 54321],
    ['192.168.1.23', 50000],
    ['fe80:0:0:0:1c2b:3aff:fe4d:5e6f', 50001]
  ]);
  const re = parseSdp(buildSdp(u));
  assert.deepEqual(re.fp, s.fp);
  assert.equal(re.cands.length, 3);
  console.log('   packed bytes:', bytes.length, ' QR chars:', b45enc(bytes).length);
  assert.ok(b45enc(bytes).length < 260);
});

await test('both code forms decode to the same signal', () => {
  const s = parseSdp(SDP);
  const bytes = packSignal({ ...s, role: 1, tag: 7 });
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  const text = 'pf1.' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  assert.deepEqual(decodeCode(b45enc(bytes)), decodeCode('  ' + text + '\n'));
});

await test('an invite link decodes to the same signal as its code', () => {
  const bytes = packSignal({ ...parseSdp(SDP), role: 0, tag: 7 });
  assert.deepEqual(b32dec(b32enc(bytes)), bytes);
  assert.deepEqual(decodeCode('https://example.com/apps/pong/#j=' + b32enc(bytes)), decodeCode(b45enc(bytes)));
  assert.throws(() => decodeCode('https://example.com/apps/pong/#j=HELLO'));
});

await test('garbage codes are rejected', () => {
  assert.throws(() => decodeCode('hello world'));
  assert.throws(() => decodeCode('00'));
});

await test('emoji code is the same from both sides', async () => {
  const a = new Uint8Array([1, 2, 3]), b = new Uint8Array([9, 8, 7]);
  assert.equal(await emojiCode(a, b), await emojiCode(b, a));
  assert.equal((await emojiCode(a, b)).split(' ').length, 4);
});

console.log(`\n${n} codec tests passed`);
