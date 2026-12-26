// What a tag holds, with no screen or radio code. A record here is
// { type, id, mediaType, encoding, lang, bytes }, close to what Chrome hands over.
// For links, `bytes` is the whole address, not the shortened form kept on the tag.

const enc = new TextEncoder();
export const utf8 = s => enc.encode(s);
export const text = (b, label = 'utf-8') => new TextDecoder(label).decode(b);
const join = parts => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
export const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
export const hex = b => [...b].map(v => v.toString(16).padStart(2, '0'));

// The order matters: Chrome uses the first one that fits.
const PREFIX = ['', 'http://www.', 'https://www.', 'http://', 'https://', 'tel:', 'mailto:', 'ftp://anonymous:anonymous@', 'ftp://ftp.',
  'ftps://', 'sftp://', 'smb://', 'nfs://', 'ftp://', 'dav://', 'news:', 'telnet://', 'imap:', 'rtsp://', 'urn:', 'pop:', 'sip:', 'sips:',
  'tftp:', 'btspp://', 'btl2cap://', 'btgoep://', 'tcpobex://', 'irdaobex://', 'file://', 'urn:epc:id:', 'urn:epc:tag:', 'urn:epc:pat:',
  'urn:epc:raw:', 'urn:epc:', 'urn:nfc:'];

/* ---------- to and from the bytes on the tag ---------- */

function pack(r) {
  const none = new Uint8Array(0);
  switch (r.type) {
    case 'empty': return [0, none, none];
    case 'text': {
      const lang = utf8(r.lang || '');
      return [1, utf8('T'), join([[lang.length | (/^utf-16/.test(r.encoding || '') ? 0x80 : 0)], lang, r.bytes])];
    }
    case 'url': {
      const url = text(r.bytes);
      const i = Math.max(0, PREFIX.findIndex((p, n) => n && url.startsWith(p)));
      return [1, utf8('U'), join([[i], utf8(url.slice(PREFIX[i].length))])];
    }
    case 'smart-poster': {
      const kids = decode(r.bytes);
      return [1, utf8('Sp'), kids ? encode(kids) : r.bytes];
    }
    case 'mime': return [2, utf8(r.mediaType || 'application/octet-stream'), r.bytes];
    case 'absolute-url': return [3, r.bytes, none];
    case 'unknown': return [5, none, r.bytes];
  }
  return r.type[0] === ':' ? [1, utf8(r.type.slice(1)), r.bytes] : [4, utf8(r.type), r.bytes];
}

export function encode(records) {
  return join(records.flatMap((r, i) => {
    const [tnf, type, payload] = pack(r), id = r.type === 'empty' ? [] : utf8(r.id || ''), short = payload.length < 256;
    const head = [(i === 0) << 7 | (i === records.length - 1) << 6 | short << 4 | (id.length > 0) << 3 | tnf, type.length];
    const n = payload.length;
    head.push(...(short ? [n] : [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255]));
    if (id.length) head.push(id.length);
    return [head, type, id, payload];
  }));
}

// Returns null when the bytes aren't a whole, well-formed message.
export function decode(b) {
  const out = [];
  let at = 0, last = false;
  while (!last) {
    if (at + 3 > b.length) return null;
    const flags = b[at++], tnf = flags & 7, typeLen = b[at++];
    if (!!(flags & 0x80) !== (out.length === 0) || flags & 0x20 || tnf > 5) return null;
    last = !!(flags & 0x40);
    let n = b[at++];
    if (!(flags & 0x10)) { if (at + 3 > b.length) return null; n = n * 2 ** 24 + (b[at] << 16 | b[at + 1] << 8 | b[at + 2]); at += 3; }
    const idLen = flags & 8 ? b[at++] : 0;
    if (!(at + typeLen + idLen + n <= b.length)) return null;
    const type = b.slice(at, at += typeLen), id = text(b.slice(at, at += idLen)), payload = b.slice(at, at += n);
    const r = unpack(tnf, type, payload);
    if (!r) return null;
    out.push({ ...r, id });
  }
  return at === b.length ? out : null;
}

function unpack(tnf, type, p) {
  const name = text(type);
  if (tnf === 0) return { type: 'empty', bytes: p };
  if (tnf === 2) return { type: 'mime', mediaType: name, bytes: p };
  if (tnf === 3) return { type: 'absolute-url', bytes: type };
  if (tnf === 4) return { type: name, bytes: p };
  if (tnf === 5) return { type: 'unknown', bytes: p };
  if (name === 'T') {
    const n = p[0] & 0x3f;
    return p.length > n ? { type: 'text', encoding: p[0] & 0x80 ? 'utf-16' : 'utf-8', lang: text(p.slice(1, 1 + n)), bytes: p.slice(1 + n) } : null;
  }
  if (name === 'U') return p.length ? { type: 'url', bytes: utf8((PREFIX[p[0]] || '') + text(p.slice(1))) } : null;
  if (name === 'Sp') return { type: 'smart-poster', bytes: p };
  return { type: ':' + name, bytes: p };
}

export const isBlank = records => records.every(r => r.type === 'empty');

/* ---------- Chrome ---------- */

export const fromChrome = message => [...message.records].map(r => ({
  type: r.recordType, id: r.id || '', mediaType: r.mediaType || undefined, encoding: r.encoding || undefined, lang: r.lang ?? undefined,
  bytes: r.data ? new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength).slice() : new Uint8Array(0)
}));

function init(r) {
  const o = { recordType: r.type };
  if (r.type === 'empty') return o;
  if (r.id) o.id = r.id;
  if (r.type === 'url' || r.type === 'absolute-url') o.data = text(r.bytes);
  else if (r.type === 'smart-poster') o.data = { records: decode(r.bytes).map(init) };
  else o.data = r.bytes;
  if (r.type === 'text') { o.lang = r.lang || 'en'; o.encoding = r.encoding || 'utf-8'; }
  if (r.type === 'mime') o.mediaType = r.mediaType;
  return o;
}
export const toChrome = records => ({ records: records.map(init) });

// The record as it ends up on the tag. Chrome and Android tidy a few things on the way.
export function asWritten(r) {
  if (r.type === 'text') return { ...r, lang: r.lang || 'en' };
  if (r.type === 'url' || r.type === 'absolute-url') return { ...r, bytes: utf8(text(r.bytes).replace(/^[a-z][a-z0-9+.-]*:/i, s => s.toLowerCase())) };
  if (r.type === 'mime') return { ...r, mediaType: (r.mediaType || '').split(';')[0].trim().toLowerCase() || 'application/octet-stream' };
  if (r.type === 'smart-poster') { const kids = decode(r.bytes); return kids ? { ...r, bytes: encode(kids.map(asWritten)) } : r; }
  if (r.type.indexOf(':') > 0) return { ...r, type: r.type.toLowerCase() };
  return r;
}

// Why Chrome would refuse to write this record, or '' when it will.
export function refusal(r, inside = false) {
  if (r.type === 'url' || r.type === 'absolute-url') return URL.canParse(text(r.bytes)) ? '' : 'its link is incomplete';
  if (r.type === 'smart-poster') {
    const kids = decode(r.bytes);
    if (!kids) return 'part of it can’t be understood';
    const count = t => kids.filter(k => k.type === t).length;
    if (count('url') !== 1 || [':s', ':t', ':act'].some(t => count(t) > 1)) return 'it isn’t put together the standard way';
    if (kids.some(k => (k.type === ':s' && k.bytes.length !== 4) || (k.type === ':act' && k.bytes.length !== 1))) return 'it isn’t put together the standard way';
    return kids.map(k => refusal(k, true)).find(Boolean) || '';
  }
  if (r.type[0] === ':') return inside && /^:[a-z0-9]/.test(r.type) ? '' : 'Chrome doesn’t allow this kind of record to be written';
  return '';
}

/* ---------- making records ---------- */

const url = s => ({ type: 'url', id: '', bytes: utf8(s) });
const MAPS = 'https://www.google.com/maps/search/?api=1&query=';
const WIFI = 'application/vnd.wfa.wsc';
const tlv = (id, v) => join([[id >> 8, id & 255, v.length >> 8, v.length & 255], v]);
const vesc = s => s.replace(/[\\,;]/g, '\\$&').replace(/\r?\n/g, '\\n');
const oops = (field, message) => { throw Object.assign(new Error(message), { field }); };

// Each kind: its form fields, how to make the record, and how to fill the form in again from one.
export const KINDS = {
  link: {
    name: 'Link', fields: [{ key: 'url', label: 'Web address', type: 'url', placeholder: 'example.com/menu' }],
    make({ url: u }) {
      let s = u.trim();
      if (!s) oops('url', 'Type a web address.');
      if (!/^[a-z][a-z0-9+.-]*:(?!\d+([/?#]|$))/i.test(s)) s = 'https://' + s;
      if (/\s/.test(s) || !URL.canParse(s)) oops('url', 'That isn’t a full web address.');
      return url(s);
    },
    read: r => r.type === 'url' && { url: text(r.bytes) }
  },
  text: {
    name: 'Text', fields: [{ key: 'text', label: 'Text', type: 'area' }],
    make({ text: t }) {
      if (!t) oops('text', 'Type some text.');
      return { type: 'text', id: '', lang: 'en', encoding: 'utf-8', bytes: utf8(t) };
    },
    read: r => r.type === 'text' && { text: textOf(r) }
  },
  wifi: {
    name: 'Wi-Fi', note: 'Android phones offer to join when they touch the tag. Anyone who can touch it can also read the password.',
    fields: [{ key: 'ssid', label: 'Network name', plain: true }, { key: 'pass', label: 'Password', plain: true, hint: 'Leave empty for an open network' }],
    make({ ssid, pass }) {
      const n = utf8(ssid).length, p = utf8(pass).length;
      if (!n) oops('ssid', 'Type the network name.');
      if (n > 32) oops('ssid', 'Network names are 32 characters at most.');
      if (p && (p < 8 || p > 63)) oops('pass', 'Wi-Fi passwords are 8 to 63 characters.');
      return { type: 'mime', id: '', mediaType: WIFI, bytes: tlv(0x100e, join([
        tlv(0x1026, [1]), tlv(0x1045, utf8(ssid)), tlv(0x1003, [0, p ? 0x20 : 1]), tlv(0x100f, [0, p ? 8 : 1]),
        tlv(0x1027, utf8(pass)), tlv(0x1020, [255, 255, 255, 255, 255, 255])])) };
    },
    read: r => r.type === 'mime' && r.mediaType === WIFI && wifiOf(r.bytes)
  },
  contact: {
    name: 'Contact',
    fields: [{ key: 'name', label: 'Name' }, { key: 'tel', label: 'Phone', type: 'tel' }, { key: 'email', label: 'Email', type: 'email' },
      { key: 'org', label: 'Company' }, { key: 'url', label: 'Website', type: 'url' }],
    make(v) {
      if (!v.name.trim()) oops('name', 'Type a name.');
      const rows = [['TEL', v.tel], ['EMAIL', v.email], ['ORG', v.org], ['URL', v.url]].filter(x => x[1].trim()).map(([k, s]) => k + ':' + vesc(s.trim()));
      const name = vesc(v.name.trim());
      return { type: 'mime', id: '', mediaType: 'text/vcard', bytes: utf8(['BEGIN:VCARD', 'VERSION:3.0', 'N:;' + name + ';;;', 'FN:' + name, ...rows, 'END:VCARD'].join('\r\n')) };
    },
    read: r => isCard(r) && cardOf(r.bytes)
  },
  phone: {
    name: 'Phone', fields: [{ key: 'tel', label: 'Number to call', type: 'tel', placeholder: '+44 20 7946 0000' }],
    make({ tel }) {
      const s = tel.replace(/[\s().-]/g, '');
      if (!/^\+?[\d*#,;]{2,}$/.test(s)) oops('tel', 'Type a phone number.');
      return url('tel:' + s.replace(/#/g, '%23'));
    },
    read: r => r.type === 'url' && /^tel:/.test(text(r.bytes)) && { tel: safe(text(r.bytes).slice(4)) }
  },
  sms: {
    name: 'Message', fields: [{ key: 'tel', label: 'Send to', type: 'tel', placeholder: '+44 20 7946 0000' }, { key: 'body', label: 'Message', type: 'area' }],
    make({ tel, body }) {
      const s = tel.replace(/[\s().-]/g, '');
      if (!/^\+?\d{2,}$/.test(s)) oops('tel', 'Type a phone number.');
      return url('sms:' + s + (body.trim() ? '?body=' + encodeURIComponent(body.trim()) : ''));
    },
    read(r) {
      const m = r.type === 'url' && /^sms:([^?]*)(?:\?body=([^&]*))?$/.exec(text(r.bytes));
      return m && { tel: m[1], body: safe(m[2] || '') };
    }
  },
  email: {
    name: 'Email', fields: [{ key: 'to', label: 'Email address', type: 'email' }, { key: 'subject', label: 'Subject', hint: 'Optional' }],
    make({ to, subject }) {
      if (!/^[^\s@?]+@[^\s@?]+$/.test(to.trim())) oops('to', 'Type an email address.');
      return url('mailto:' + to.trim() + (subject.trim() ? '?subject=' + encodeURIComponent(subject.trim()) : ''));
    },
    read(r) {
      const m = r.type === 'url' && /^mailto:([^?]*)(?:\?subject=([^&]*))?$/.exec(text(r.bytes));
      return m && { to: m[1], subject: safe(m[2] || '') };
    }
  },
  place: {
    name: 'Place', fields: [{ key: 'q', label: 'Address or coordinates', placeholder: '10 Downing Street, London' }],
    make({ q }) {
      if (!q.trim()) oops('q', 'Type an address, or two coordinates.');
      return url(MAPS + encodeURIComponent(q.trim()));
    },
    read: r => r.type === 'url' && text(r.bytes).startsWith(MAPS) && { q: safe(text(r.bytes).slice(MAPS.length)) }
  },
  app: {
    name: 'App', note: 'Opens an Android app, or its Play Store page if it isn’t installed.',
    fields: [{ key: 'pkg', label: 'Play Store link or package name', placeholder: 'com.example.app', plain: true }],
    make({ pkg }) {
      const s = (/[?&]id=([\w.]+)/.exec(pkg) || [, pkg.trim()])[1];
      if (!/^[a-z]\w*(\.[a-z]\w*)+$/i.test(s)) oops('pkg', 'Paste the app’s Play Store link.');
      return { type: 'android.com:pkg', id: '', bytes: utf8(s) };
    },
    read: r => r.type === 'android.com:pkg' && { pkg: text(r.bytes) }
  },
  custom: {
    name: 'Custom', note: 'For apps and machines that look for their own kind of record.',
    fields: [{ key: 'type', label: 'Record type', placeholder: 'application/json', plain: true, hint: 'A media type, or a name like example.com:thing' },
      { key: 'as', label: 'Content is', options: { text: 'Text', hex: 'Hex bytes' } }, { key: 'data', label: 'Content', type: 'area', plain: true }],
    make({ type, as, data }) {
      const t = type.trim().toLowerCase(), media = /^[\w.+-]+\/[\w.+-]+$/.test(t);
      if (!media && !/^[a-z0-9-]+(\.[a-z0-9-]+)+:[\w:!()+,\-=@;$*'.]+$/.test(t)) oops('type', 'Use a media type, or a name like example.com:thing.');
      const digits = data.replace(/0x|[\s:,]/gi, '');
      if (as === 'hex' && !/^([\da-f]{2})*$/i.test(digits)) oops('data', 'Hex is pairs of 0 to 9 and A to F.');
      const bytes = as === 'hex' ? Uint8Array.from(digits.match(/../g) || [], x => parseInt(x, 16)) : utf8(data);
      return media ? { type: 'mime', id: '', mediaType: t, bytes } : { type: t, id: '', bytes };
    },
    read(r) {
      if (r.mediaType === WIFI || r.mediaType === 'application/x-tagalong' || (r.type !== 'mime' && !/^[^:]+:./.test(r.type))) return null;
      const s = text(r.bytes), plain = same(utf8(s), r.bytes) && !/[\0-\x08\x0e-\x1f]/.test(s);
      return { type: r.type === 'mime' ? r.mediaType : r.type, as: plain ? 'text' : 'hex', data: plain ? s : hex(r.bytes).join(' ') };
    }
  }
};

// Fills a form in from a record, but only if the form would make exactly that record again.

// Ready-made links. Each one asks for the few things it needs and makes an ordinary web link, which is what it's read back as.
const PROFILES = { instagram: ['Instagram', 'www.instagram.com/'], tiktok: ['TikTok', 'www.tiktok.com/@'], youtube: ['YouTube', 'www.youtube.com/@'], facebook: ['Facebook', 'www.facebook.com/'], x: ['X', 'x.com/'], linkedin: ['LinkedIn', 'www.linkedin.com/in/'] };
const ROUTE = 'https://www.google.com/maps/dir/?api=1&destination=', BY = { driving: 'Car', walking: 'On foot', bicycling: 'Bike', transit: 'Public transport' };
export const READY = {
  whatsapp: {
    name: 'WhatsApp chat', note: 'Opens a WhatsApp chat with this number.',
    fields: [{ key: 'tel', label: 'WhatsApp number', type: 'tel', placeholder: '+44 7700 900123' }, { key: 'body', label: 'Message', type: 'area', hint: 'Optional. It’s typed in for them, ready to send.' }],
    make({ tel, body }) {
      const s = tel.replace(/\(0\)|[\s().-]/g, '').replace(/^(\+|00)/, '');
      if (!/^[1-9]\d{6,14}$/.test(s)) oops('tel', 'Type the whole number with its country code, like +44.');
      return url('https://wa.me/' + s + (body.trim() ? '?text=' + encodeURIComponent(body.trim()) : ''));
    }
  },
  review: {
    name: 'Google review',
    fields: [{ key: 'url', label: 'Your review link', type: 'url', placeholder: 'g.page/r/…/review', hint: 'In your Google Business Profile, choose to ask for reviews, then copy the link it gives you.' }],
    make({ url: u }) {
      const r = KINDS.link.make({ url: u }), host = new URL(text(r.bytes)).hostname;
      if (!/^(g\.page|(maps\.app\.)?goo\.gl|g\.co|share\.google|([\w-]+\.)*google\.(com|co|[a-z]{2})(\.[a-z]{2})?)$/.test(host)) oops('url', 'That isn’t a Google link.');
      return r;
    }
  },
  social: {
    name: 'Social profile',
    fields: [{ key: 'on', label: 'Where', options: Object.fromEntries(Object.entries(PROFILES).map(([k, v]) => [k, v[0]])) }, { key: 'who', label: 'Username', plain: true, placeholder: '@yourname' }],
    make({ on, who }) {
      const s = who.trim().replace(/^@/, '');
      if (/^https?:\/\//i.test(s)) return KINDS.link.make({ url: s });
      if (!s || /[\s/?#]/.test(s)) oops('who', 'Type just the username.');
      return url('https://' + PROFILES[on][1] + encodeURIComponent(s));
    }
  },
  directions: {
    name: 'Directions', note: 'Opens Google Maps with the way there from wherever you are. Anyone who touches the tag can see the address.',
    fields: [{ key: 'to', label: 'Going to', placeholder: '10 Downing Street, London' }, { key: 'by', label: 'By', options: BY }],
    make({ to, by }) {
      if (!to.trim()) oops('to', 'Type an address.');
      return url(ROUTE + encodeURIComponent(to.trim()) + '&travelmode=' + by);
    }
  }
};
export const FORMS = { ...KINDS, ...READY };

export function toForm(r) {
  for (const kind of ['phone', 'sms', 'email', 'place', 'link', 'text', 'wifi', 'contact', 'app', 'custom']) {
    const values = KINDS[kind].read(r);
    if (!values) continue;
    try { if (same(encode([KINDS[kind].make(values)]), encode([r]))) return { kind, values }; } catch (e) {}
  }
  return null;
}

/* ---------- reading records ---------- */

const safe = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };

export function textOf(r) {
  if (!/^utf-16/.test(r.encoding || '')) return text(r.bytes);
  const b = r.bytes, little = r.encoding === 'utf-16le' || (b[0] === 0xff && b[1] === 0xfe);
  return text(b, little ? 'utf-16le' : 'utf-16be');
}

// Bit flags, from the Wi-Fi Simple Configuration spec.
const AUTH = [[0x20, 'WPA2'], [2, 'WPA'], [0x10, 'WPA2 Enterprise'], [8, 'WPA Enterprise'], [4, 'WEP, shared key'], [1, 'Open']], CIPHER = [[8, 'AES'], [4, 'TKIP'], [2, 'WEP']];
const flags = (list, n) => list.filter(x => n & x[0]).map(x => x[1]).join(' and ');

function wifiOf(b, more) {
  const v = { ssid: '', pass: '' };
  const walk = p => {
    for (let at = 0; at + 4 <= p.length;) {
      const id = p[at] << 8 | p[at + 1], n = p[at + 2] << 8 | p[at + 3], body = p.slice(at + 4, at + 4 + n);
      if (id === 0x100e) walk(body);
      if (id === 0x1045) v.ssid = text(body);
      if (id === 0x1027) v.pass = text(body);
      if (more && id === 0x1003 && n === 2) more.auth = flags(AUTH, body[0] << 8 | body[1]);
      if (more && id === 0x100f && n === 2) more.cipher = flags(CIPHER, body[0] << 8 | body[1]);
      at += 4 + n;
    }
  };
  walk(b);
  return v.ssid ? v : null;
}

const isCard = r => r.type === 'mime' && /^text\/(x-)?vcard/i.test(r.mediaType);
function cardOf(b, more = {}) {
  const v = { name: '', tel: '', email: '', org: '', url: '' }, KEY = { FN: 'name', TEL: 'tel', EMAIL: 'email', ORG: 'org', URL: 'url' };
  const EXTRA = { TITLE: 'Job title', ADR: 'Address', BDAY: 'Birthday', NOTE: 'Note' };
  let n = '';
  for (const line of text(b).replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const m = /^(?:[\w-]+\.)?([\w-]+)[^:]*:(.*)$/.exec(line);
    if (!m) continue;
    const s = m[2].replace(/\\([\\,;nN])/g, (_, c) => /n/i.test(c) ? '\n' : c), key = KEY[m[1].toUpperCase()];
    if (key && !v[key]) v[key] = s;
    const extra = EXTRA[m[1].toUpperCase()];
    if (extra) more[extra] ||= extra === 'Address' ? s.split(';').filter(Boolean).join(', ') : s;
    if (m[1].toUpperCase() === 'N') n = s.split(';').slice(0, 2).reverse().join(' ').trim();
  }
  v.name ||= n;
  return v;
}

// What to show for a record: { kind, label, title, rows, open }.
export function describe(r) {
  const d = (kind, label, title, rows = [], open) => ({ kind, label, title, rows: rows.filter(x => x[1]), open });
  if (r.type === 'empty') return d('blank', 'Empty', 'Nothing on it');
  if (r.type === 'text') return d('text', 'Text', textOf(r));
  if (r.type === 'url' || r.type === 'absolute-url') return aboutUrl(text(r.bytes), d);
  if (r.type === 'smart-poster') {
    const kids = decode(r.bytes), link = kids?.find(k => k.type === 'url'), titles = kids?.filter(k => k.type === 'text') || [];
    if (!link) return d('data', 'Smart poster', 'A poster that can’t be understood');
    const at = describe(link), kid = t => kids.find(k => k.type === t)?.bytes, size = kid(':s'), act = kid(':act'), type = kid(':t');
    return { ...at, label: 'Smart poster', title: titles[0] ? textOf(titles[0]) : at.title, rows: [...titles[0] ? [['Goes to', text(link.bytes)]] : at.rows,
      ['Asks phones to', act && ['Open it now', 'Save it for later', 'Open it for editing'][act[0]]],
      ['File type', type && text(type)], ['File size', size?.length === 4 && size.reduce((n, x) => n * 256 + x, 0).toLocaleString() + ' bytes']].filter(x => x[1]) };
  }
  if (r.type === 'android.com:pkg') return d('app', 'App', text(r.bytes), [], ['Find it on Google Play', 'https://play.google.com/store/apps/details?id=' + encodeURIComponent(text(r.bytes))]);
  if (r.type === 'mime') {
    const more = {}, w = r.mediaType === WIFI && wifiOf(r.bytes, more);
    if (w) return d('wifi', 'Wi-Fi', w.ssid, [['Password', w.pass || 'None, it’s an open network'], ['Security', w.pass && more.auth], ['Encryption', w.pass && more.cipher]]);
    if (isCard(r)) { const c = cardOf(r.bytes, more); return d('contact', 'Contact', c.name || 'No name', [['Phone', c.tel], ['Email', c.email], ['Company', c.org], ['Website', c.url], ...Object.entries(more)]); }
    if (r.mediaType === 'application/x-tagalong') return d('sealed', 'Encrypted', 'Encrypted by Tagalong');
    if (/^text\/|json|xml/i.test(r.mediaType)) return d('text', r.mediaType, text(r.bytes));
    return d('data', 'File', r.mediaType);
  }
  return d('data', 'Data', r.type === 'unknown' ? 'No type given' : r.type.replace(/^:/, ''));
}

function aboutUrl(u, d) {
  const scheme = (/^([a-z][a-z0-9+.-]*):/i.exec(u) || [, ''])[1].toLowerCase(), rest = u.slice(scheme.length + 1);
  const [to, q = ''] = rest.split('?'), ask = new URLSearchParams(q);
  if (scheme === 'tel') return d('phone', 'Phone', safe(rest), [], ['Call', u]);
  if (scheme === 'sms' || scheme === 'smsto') return d('sms', 'Text message', safe(to), [['Message', ask.get('body')]], ['Write the message', u]);
  if (scheme === 'mailto') return d('email', 'Email', safe(to), [['Subject', ask.get('subject')], ['Message', ask.get('body')]], ['Write the email', u]);
  if (u.startsWith(MAPS)) return d('place', 'Place', safe(u.slice(MAPS.length)), [], ['Show on the map', u]);
  if (u.startsWith(ROUTE)) { const go = new URLSearchParams(q); return d('place', 'Directions', go.get('destination'), [['By', BY[go.get('travelmode')]]], ['Show the way', u]); }
  if (/^https:\/\/wa\.me\/\d+(\?|$)/.test(u)) return d('sms', 'WhatsApp chat', '+' + /\d+/.exec(rest)[0], [['Message', ask.get('text')]], ['Open the chat', u]);
  if (scheme === 'geo') return d('place', 'Place', ask.get('q') || to, [], ['Show on the map', u]);
  if (scheme === 'http' || scheme === 'https') return d('link', 'Link', u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), [['Full address', u], ['Security', scheme === 'http' && 'Not encrypted (http)']], ['Open the link', u]);
  return d('link', 'Link', u);
}

// Who made the chip, from the first part of its serial number (ISO/IEC 7816-6).
const MAKERS = { 1: 'Motorola', 2: 'STMicroelectronics', 3: 'Hitachi', 4: 'NXP', 5: 'Infineon', 7: 'Texas Instruments', 8: 'Fujitsu', 11: 'Oki', 12: 'Toshiba', 14: 'Samsung', 22: 'EM Microelectronic', 29: 'Shanghai Fudan' };
export function maker(serial) {
  const b = serial.split(':').map(x => parseInt(x, 16));
  if (b.length === 7) return MAKERS[b[0]] || '';
  return b.length === 8 && b[7] === 0xe0 ? MAKERS[b[6]] || '' : '';   // ISO 15693 tags, last byte first
}

// What a serial number gives away about the tag: [label, value] pairs. The kind is a good guess, not something the tag says.
export function aboutSerial(serial) {
  const b = serial ? serial.split(':').map(x => parseInt(x, 16)) : [];
  if (!b.length) return [['Serial number', 'This tag doesn’t give one']];
  const kind = b.length === 8 && b[7] === 0xe0 ? 'Long range tag (NFC-V, ISO 15693)' : [4, 7, 10].includes(b.length) ? 'Short range tag (ISO 14443)' : '';
  const random = b.length === 4 && b[0] === 8;
  return [['Serial length', `${b.length} bytes`], ['Same every time', random ? 'No, this kind changes on every tap' : 'Yes, normally'],
    ['Unique', random ? 'No' : b.length === 4 ? 'Not guaranteed, short serials get reused' : 'Yes, unless it’s a clone'], ['Chip maker', maker(serial)], ['Probably', kind]].filter(x => x[1]);
}

/* ---------- size and saving ---------- */

// Roughly what each common sticker has room for. Chrome can't ask a tag how big it is.
const STICKERS = [[137, 'an NTAG213 sticker, the usual small kind'], [492, 'an NTAG215 sticker, but not an NTAG213'], [868, 'an NTAG216 sticker, but nothing smaller']];
export const sticker = n => { const i = STICKERS.findIndex(x => n <= x[0]); return i < 0 ? 'Bigger than NTAG216' : `${['NTAG213', 'NTAG215', 'NTAG216'][i]}, ${Math.round(n / STICKERS[i][0] * 100)}% full`; };
export const fits = n => { const s = STICKERS.find(x => n <= x[0]); return s ? 'Fits ' + s[1] : 'Too big for the usual stickers'; };

export const freeze = records => records.map(r => ({ ...r, bytes: btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')) }));
export const thaw = saved => saved.map(r => ({ ...r, bytes: Uint8Array.from(atob(r.bytes), c => c.charCodeAt(0)) }));
