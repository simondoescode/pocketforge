// Your own keys, and what they open. Web NFC can't send a key to a chip, so nothing here talks to a protected card.
// It encrypts what is written to ordinary tags, reads that back, and checks links from secure chips.
import { encode, decode, utf8, text, hex, same } from './ndef.js';

export const SEALED = 'application/x-tagalong';
const AES = 'AES-GCM', HEAD = 17;   // version, 4 bytes saying which key, 12 random bytes
const join = (...parts) => Uint8Array.from(parts.flatMap(p => [...p]));
const bytesOf = s => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));
const plainHex = b => hex(b).join('');

/* ---------- keys: { id, name, key }, both in hex ---------- */

export async function makeKey(name, bytes = crypto.getRandomValues(new Uint8Array(32))) {
  const id = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0, 4);
  return { id: plainHex(id).toUpperCase(), name, key: plainHex(bytes) };
}

const PREFIX = 'TAGALONG-KEY:';
export const isKeyText = s => s.trim().toUpperCase().startsWith(PREFIX);
export const keyText = k => PREFIX + encodeURIComponent(k.name) + ':' + k.key;

// Takes hex, Base64 or a key shown by Tagalong. Gives { name, bytes }, or throws a message to show.
export function parseKey(input) {
  let s = input.trim(), name = '';
  if (isKeyText(s)) { const at = s.lastIndexOf(':'); try { name = decodeURIComponent(s.slice(PREFIX.length, at)).slice(0, 40); } catch (e) {} s = s.slice(at + 1); }
  const digits = s.replace(/^0x/i, '').replace(/[\s:,-]/g, '');
  let bytes = null;
  if (/^([\da-f]{2})+$/i.test(digits)) bytes = bytesOf(digits);
  else if (/^[\w+/-]+={0,2}$/.test(s)) try { bytes = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); } catch (e) {}
  if (!bytes) throw new Error('A key is written in hex or Base64.');
  if (bytes.length === 6) throw new Error('That’s a key for a door or travel card. Chrome has no way to send one to a card, so it can’t be used here.');
  if (bytes.length !== 16 && bytes.length !== 32) throw new Error(`A key is 16 or 32 bytes. This is ${bytes.length}.`);
  return { name, bytes };
}

/* ---------- Tagalong's own encrypted record ---------- */

export const isSealed = r => r.type === 'mime' && r.mediaType === SEALED && r.bytes.length > HEAD + 16 && r.bytes[0] === 1;
export const keyIdOf = r => plainHex(r.bytes.slice(1, 5)).toUpperCase();
const load = (k, name, use) => crypto.subtle.importKey('raw', bytesOf(k.key), name, false, [use]);

export async function seal(records, k) {
  const head = join([1], bytesOf(k.id), crypto.getRandomValues(new Uint8Array(12)));
  const body = await crypto.subtle.encrypt({ name: AES, iv: head.slice(5), additionalData: head }, await load(k, AES, 'encrypt'), encode(records));
  return { type: 'mime', id: '', mediaType: SEALED, bytes: join(head, new Uint8Array(body)) };
}

// Gives { records, key }, { missing: id } without the right key, or { damaged: true }.
export async function unseal(r, keys) {
  const id = keyIdOf(r), head = r.bytes.slice(0, HEAD), mine = keys.filter(k => k.id === id);
  if (!mine.length) return { missing: id };
  for (const key of mine) {
    try {
      const records = decode(new Uint8Array(await crypto.subtle.decrypt({ name: AES, iv: head.slice(5), additionalData: head }, await load(key, AES, 'decrypt'), r.bytes.slice(HEAD))));
      if (records) return { records, key };
    } catch (e) {}
  }
  return { damaged: true };
}

/* ---------- links from secure chips (NTAG 424 DNA and similar, NXP AN12196) ---------- */

// Finds the changing code such a chip puts in its link: { cmac, picc } or { cmac, uid, ctr }, in hex.
export function secureLink(url) {
  if (!/^https?:/i.test(url) || !URL.canParse(url)) return null;
  const all = [...new URL(url).searchParams], pick = n => all.find(x => new RegExp(`^[\\da-f]{${n}}$`, 'i').test(x[1]))?.[1];
  const cmac = pick(16), picc = pick(32), uid = pick(14), ctr = pick(6);
  return cmac && picc ? { cmac, picc } : cmac && uid && ctr ? { cmac, uid, ctr } : null;
}

const xor = (a, b) => a.map((v, i) => v ^ b[i]);
const ZERO = new Uint8Array(16);
const block = async (key, b) => new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv: ZERO }, key, b)).slice(0, 16);

async function cmacOf(raw, message) {
  const key = await crypto.subtle.importKey('raw', raw, 'AES-CBC', false, ['encrypt']);
  const twice = b => { const out = b.map((v, i) => (v << 1 | (b[i + 1] ?? 0) >> 7) & 255); if (b[0] & 0x80) out[15] ^= 0x87; return out; };
  const k1 = twice(await block(key, ZERO)), n = Math.max(1, Math.ceil(message.length / 16)), whole = message.length > 0 && message.length % 16 === 0;
  let state = ZERO;
  for (let i = 0; i < n - 1; i++) state = await block(key, xor(message.slice(i * 16, i * 16 + 16), state));
  const last = new Uint8Array(16), tail = message.slice((n - 1) * 16);
  last.set(tail);
  if (!whole) last[tail.length] = 0x80;
  return block(key, xor(xor(last, whole ? k1 : twice(k1)), state));
}

// Web Crypto insists on padding, so add a last block that is nothing but padding.
async function decryptBlock(raw, b) {
  const key = await crypto.subtle.importKey('raw', raw, 'AES-CBC', false, ['encrypt', 'decrypt']);
  const pad = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv: b }, key, new Uint8Array(0)));
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: ZERO }, key, join(b, pad)));
}

// Tries your keys on such a link. Gives { serial, taps, key, genuine } or null. The chip can sign more of the link
// than the usual setup does, so a signature that doesn't match isn't proof of a fake.
export async function openLink(link, keys) {
  const mine = keys.filter(k => k.key.length === 32);
  let seen = null;
  for (const a of link.picc ? mine : [null]) {
    let uid, ctr;
    if (link.picc) {
      const p = await decryptBlock(bytesOf(a.key), bytesOf(link.picc));
      if (p[0] !== 0xc7 || p[1] !== 4) continue;   // serial and count both there, chip by NXP
      uid = p.slice(1, 8); ctr = p.slice(8, 11);
    } else { uid = bytesOf(link.uid); ctr = bytesOf(link.ctr).reverse(); }
    const found = { serial: hex(uid).join(':'), taps: ctr[0] | ctr[1] << 8 | ctr[2] << 16, key: a, genuine: false };
    for (const b of mine) {
      const session = await cmacOf(bytesOf(b.key), join([0x3c, 0xc3, 0, 1, 0, 0x80], uid, ctr));
      const mac = (await cmacOf(session, new Uint8Array(0))).filter((_, i) => i % 2);
      if (same(mac, bytesOf(link.cmac))) return { ...found, key: b, genuine: true };
    }
    if (a) seen ||= found;
  }
  return seen;
}

/* ---------- other people's encrypted contents ---------- */

// Why a record looks encrypted, or ''. Only a guess for plain data: compressed files look just as random.
export function looksEncrypted(r) {
  if (isSealed(r) || !['mime', 'unknown', 'text'].includes(r.type) && r.type.indexOf(':') < 1) return '';
  const s = text(r.bytes);
  if (/^-----BEGIN PGP MESSAGE/.test(s)) return 'Encrypted with PGP';
  if (/^eyJ[\w-]+\.[\w-]*\.[\w-]+\.[\w-]+\.[\w-]+$/.test(s)) return 'An encrypted token (JWE)';
  if (/^eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+$/.test(s)) return 'Signed, not encrypted (JWT)';
  const media = r.mediaType || '';
  if (/pgp-encrypted|pkcs7-mime|\bjose\b/i.test(media)) return 'Encrypted';
  const n = r.bytes.length, expected = 256 * (1 - (255 / 256) ** n);
  if (r.type === 'text' || n < 32 || /^(image|audio|video|font)\/|zip|compress|wfa|bluetooth/i.test(media) || same(utf8(s), r.bytes)) return '';
  return new Set(r.bytes).size > expected * 0.9 ? 'Looks encrypted or compressed' : '';
}
