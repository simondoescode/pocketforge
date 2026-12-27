// Pocket Notes reminder server. No packages to install: needs only Node 20 or newer.
//
// A phone tells it when to be woken, and at each time it sends that phone an empty push. It never learns what a
// note says, who anyone is, or even that two reminders are for the same note.
//
//   POST /sync   { dev, endpoint, times, test? }   replace this phone's times
//   POST /forget { dev }                           delete this phone
//   GET  /key                                      the public key phones subscribe with
import { createServer } from 'node:http';
import { createHash, webcrypto } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const env = process.env;
const PORT = +(env.PORT || 8787), HOST = env.HOST || '127.0.0.1', DIR = env.DATA || './data';
const SITES = (env.SITES || 'https://simondoescode.github.io').split(',').map(s => s.trim());
const CONTACT = env.CONTACT || 'https://simondoescode.github.io/pocketforge/';
const MAX_PHONES = +(env.MAX_PHONES || 200), MAX_TIMES = 200, LATE = 24 * 36e5;
// Only the real push services, so nobody can use this to send requests anywhere else.
const PUSH = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)+notify\.windows\.com$/];
const okEndpoint = s => { try { const u = new URL(s); return s.length < 1000 && ((u.protocol === 'https:' && !u.port && PUSH.some(p => p.test(u.hostname))) || (!!env.TEST_PUSH && s.startsWith(env.TEST_PUSH))); } catch { return false; } };

mkdirSync(DIR, { recursive: true, mode: 0o700 });
const file = n => join(DIR, n);
const write = (n, v) => { writeFileSync(file(n + '.new'), JSON.stringify(v), { mode: 0o600 }); renameSync(file(n + '.new'), file(n)); };
const b64 = b => Buffer.from(b).toString('base64url');

/* ---- the key that proves pushes come from this server ---- */

const EC = { name: 'ECDSA', namedCurve: 'P-256' };
if (!existsSync(file('key.json'))) {
  const pair = await webcrypto.subtle.generateKey(EC, true, ['sign', 'verify']);
  write('key.json', { public: b64(await webcrypto.subtle.exportKey('raw', pair.publicKey)), private: await webcrypto.subtle.exportKey('jwk', pair.privateKey) });
}
const saved = JSON.parse(readFileSync(file('key.json'))), secret = await webcrypto.subtle.importKey('jwk', saved.private, EC, false, ['sign']);
const passes = new Map();
async function pass(origin) {
  const p = passes.get(origin); if (p && p.until > Date.now()) return p.header;
  const body = [{ typ: 'JWT', alg: 'ES256' }, { aud: origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: CONTACT }].map(x => b64(JSON.stringify(x))).join('.');
  const sig = await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, secret, Buffer.from(body));
  const header = `vapid t=${body}.${b64(sig)}, k=${saved.public}`;
  passes.set(origin, { header, until: Date.now() + 6 * 36e5 }); return header;
}

/* ---- phones ---- */

const phones = new Map(existsSync(file('phones.json')) ? JSON.parse(readFileSync(file('phones.json'))) : []);
let dirty = false;
const flush = () => { if (dirty) { write('phones.json', [...phones]); dirty = false; } };

async function push(id, phone) {
  let r;
  try { r = await fetch(phone.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Authorization: await pass(new URL(phone.endpoint).origin), TTL: '86400', Urgency: 'high', 'Content-Length': '0' } }); }
  catch (e) { console.error('push failed:', e.message); return false; }
  if (r.status === 404 || r.status === 410) { if (phones.get(id)?.endpoint === phone.endpoint) phones.delete(id); dirty = true; console.log('a phone unsubscribed'); return true; }
  if (r.ok) return true;
  console.error('push refused:', r.status, (await r.text()).slice(0, 200));
  return r.status >= 400 && r.status < 500 && r.status !== 429;   // trying again won't help
}
const busy = new Set();
async function tick() {
  const now = Date.now();
  await Promise.all([...phones].map(async ([id, p]) => {
    if (busy.has(id) || !(p.times[0] <= now) || (p.wait || 0) > now) return;
    busy.add(id);
    try {
      if (p.times[0] < now - LATE || await push(id, p)) { p.times = p.times.filter(t => t > now); delete p.wait; delete p.tries; }
      else { p.tries = (p.tries || 0) + 1; p.wait = now + Math.min(15 * 2 ** p.tries, 900) * 1000; }
      dirty = true;
    } finally { busy.delete(id); }
  }));
  flush();
}
setInterval(tick, +(env.TICK || 5000));

/* ---- web ---- */

const recent = new Map(); setInterval(() => recent.clear(), 60000).unref();
const many = who => { const n = (recent.get(who) || 0) + 1; recent.set(who, n); return n > 60; };
const read = req => new Promise((res, rej) => { let s = ''; req.setEncoding('utf8'); req.on('data', d => { s += d; if (s.length > 16000) { rej(new Error('too big')); req.destroy(); } }); req.on('end', () => { try { res(JSON.parse(s)); } catch (e) { rej(e); } }); req.on('error', rej); });

createServer(async (req, res) => {
  const site = req.headers.origin;
  if (SITES.includes(site)) { res.setHeader('Access-Control-Allow-Origin', site); res.setHeader('Vary', 'Origin'); }
  const say = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  const path = req.url.split('?')[0].replace(/\/+$/, '');
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' }); return res.end(); }
  if (req.method === 'GET' && path.endsWith('/key')) return say(200, { key: saved.public });
  if (req.method === 'GET' && path.endsWith('/health')) return say(200, { ok: true });
  if (req.method !== 'POST') return say(404, { error: 'not found' });
  if (many((req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress)) return say(429, { error: 'slow down' });
  let b; try { b = await read(req); } catch { return res.destroyed || say(400, { error: 'bad request' }); }
  if (typeof b?.dev !== 'string' || !/^[0-9a-f]{32}$/.test(b.dev)) return say(400, { error: 'bad device' });
  const id = createHash('sha256').update(b.dev).digest('hex');
  if (path.endsWith('/forget')) { phones.delete(id); dirty = true; flush(); return say(200, { ok: true }); }
  if (!path.endsWith('/sync')) return say(404, { error: 'not found' });
  if (!okEndpoint(b.endpoint) || !Array.isArray(b.times) || b.times.length > MAX_TIMES || !b.times.every(t => Number.isSafeInteger(t) && t > 0)) return say(400, { error: 'bad list' });
  if (!phones.has(id) && phones.size >= MAX_PHONES) return say(503, { error: 'full' });
  const now = Date.now(), old = phones.get(id);
  // Keep any that are due but not sent yet: the phone leaves those out once their time has passed.
  const owed = old?.endpoint === b.endpoint ? old.times.filter(t => t <= now) : [];
  const phone = { endpoint: b.endpoint, times: [...new Set([...owed, ...b.times])].sort((x, y) => x - y), ...(owed.length && { wait: old.wait, tries: old.tries }) };
  phones.set(id, phone); dirty = true; flush();
  if (b.test === true && !await push(id, phone)) return say(502, { error: 'push failed' });
  say(200, { ok: true });
}).listen(PORT, HOST, () => console.log(`Reminder server on http://${HOST}:${PORT}, ${phones.size} phones`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { flush(); process.exit(0); });
