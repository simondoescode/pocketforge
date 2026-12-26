// Filling in {number}, {serial} and list columns for each tag, and getting lists and QR codes in and out.
import { KINDS, FORMS, toForm, utf8, decode, text, textOf } from './ndef.js';

const TOKEN = /\{([\w -]{1,30})\}/g;
const names = v => Object.values(v).flatMap(s => [...String(s).matchAll(TOKEN)].map(m => m[1].trim().toLowerCase()));
export const uses = (draft, name) => draft.some(d => d.kind && names(d.values).includes(name));
export const hasBlanks = s => new RegExp(TOKEN.source).test(s);

// `data` maps names to what goes in. A name that isn't there is left as typed, since text can have braces of its own.
export function fill({ kind, values }, data) {
  return Object.fromEntries(Object.entries(values).map(([k, s]) => [k, String(s).replace(TOKEN, (all, name, at) => {
    const v = data[name.trim().toLowerCase()];
    return v === undefined ? all : kind === 'link' && at > 0 ? encodeURIComponent(v) : v;
  })]));
}
export const build = (draft, data) => draft.map(d => d.raw || FORMS[d.kind].make(fill(d, data)));
export const plainSerial = s => s.replace(/:/g, '').toUpperCase();

// Commas, semicolons or tabs, whichever the first line has most of.
export function parseList(source) {
  const s = source.replace(/^\ufeff/, ''), first = s.split('\n', 1)[0];
  const sep = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = [];
  let row = [], cell = '', quoted = false;
  const endRow = () => { row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === sep) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n') endRow();
    else if (c !== '\r') cell += c;
  }
  endRow();
  return rows;
}
export const lines = s => s.replace(/^\ufeff/, '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);

// One line of a plain list, or a QR code: the kind of record it most likely means.
export function guess(s) {
  const wifi = /^WIFI:/i.test(s) && Object.fromEntries([...s.slice(5).matchAll(/([TSPH]):((?:\\.|[^;\\])*);/gi)].map(m => [m[1].toUpperCase(), m[2].replace(/\\(.)/g, '$1')]));
  const make = (kind, values) => { try { KINDS[kind].make(values); return { kind, values }; } catch (e) { return null; } };
  if (wifi) { const w = make('wifi', { ssid: wifi.S || '', pass: /^nopass$/i.test(wifi.T || '') ? '' : wifi.P || '' }); if (w) return w; }
  if (/^BEGIN:VCARD/i.test(s)) { const raw = { type: 'mime', id: '', mediaType: 'text/vcard', bytes: utf8(s) }; return toForm(raw) || { raw }; }
  const sms = /^smsto:([^:]*):?([\s\S]*)$/i.exec(s);
  if (sms) { const m = make('sms', { tel: sms[1], body: sms[2] }); if (m) return m; }
  const raw = { type: 'url', id: '', bytes: utf8(s) };
  if (/^[a-z][a-z0-9+.-]*:\S+$/i.test(s) && !/^(?!tel:|sms:)[\w.-]+:\d+(\/|$)/i.test(s) && URL.canParse(s)) return toForm(raw) || { raw };
  if (/^([\w-]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(s)) return make('link', { url: s });
  return { kind: 'text', values: { text: s } };
}

// What a QR code would say to do the same as a record, or '' when there is no such thing. The other way round from `guess`.
export function toQr(r) {
  if (r.type === 'url' || r.type === 'absolute-url') return text(r.bytes);
  if (r.type === 'text') return textOf(r);
  if (r.type === 'android.com:pkg') return 'https://play.google.com/store/apps/details?id=' + encodeURIComponent(text(r.bytes));
  if (r.type === 'smart-poster') { const link = decode(r.bytes)?.find(k => k.type === 'url'); return link ? text(link.bytes) : ''; }
  if (r.type !== 'mime') return '';
  const wifi = KINDS.wifi.read(r), esc = s => s.replace(/[\\;,:"]/g, '\\$&');
  if (wifi) return `WIFI:T:${wifi.pass ? 'WPA' : 'nopass'};S:${esc(wifi.ssid)};${wifi.pass ? `P:${esc(wifi.pass)};` : ''};`;
  return /^text\/|json/i.test(r.mediaType) ? text(r.bytes) : '';
}

// The same serial number the ways other systems write it. `how` is hex or decimal. Returns null if it isn't one.
export function serialForms(input, how = 'hex') {
  const s = input.replace(/^0x/i, '').replace(/[\s:.,-]/g, '');
  let digits = s;
  if (how === 'decimal') {
    if (!/^\d{1,20}$/.test(s)) return null;
    digits = BigInt(s).toString(16);
    // Serial numbers are 4, 7, 8 or 10 bytes, and a decimal one has lost any zeros at the front.
    digits = digits.padStart([8, 14, 16, 20].find(n => n >= digits.length) || digits.length, '0');
  }
  if (!/^([\da-f]{2}){1,10}$/i.test(digits)) return null;
  const bytes = digits.toUpperCase().match(/../g), back = [...bytes].reverse(), number = b => BigInt('0x' + b.join('')).toString().padStart(b.length === 4 ? 10 : 0, '0');
  return [['Hex', bytes.join(':')], ['Hex, no colons', bytes.join('')], ['Decimal', number(bytes)], ['Hex, reversed', back.join(':')], ['Reversed, no colons', back.join('')], ['Decimal, reversed', number(back)]];
}

// What's on a tag comes from strangers, so nothing in the file may start like a spreadsheet formula.
export const toCsv = rows => '\ufeff' + rows.map(r => r.map(c => {
  const s = String(c ?? ''), v = /^[=@\t\r]|^[+-](?![\d ().-]*$)/.test(s) ? "'" + s : s;
  return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}).join(',')).join('\r\n');

// What another app shared, as something to write. Android puts the link in the text, often after its title.
export function fromShare({ title = '', text: words = '', url = '' }) {
  const link = [url, words, title].flatMap(s => s.match(/https?:\/\/\S+/gi) || []).pop()?.replace(/[)\].,;:!"'”’]+$/, '');
  const s = link || words.trim() || title.trim();
  return s ? guess(s) : null;
}
