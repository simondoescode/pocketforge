// Pretend tags, for trying the app on a computer. Only loaded when the address ends in ?sim.
// Each button at the top holds that tag to the phone. Press it again to take it away.
import { decode, encode, utf8, asWritten, KINDS } from './ndef.js';

const make = (kind, v) => KINDS[kind].make(v);
const tag = (serial, records, more) => ({ serial, bytes: records && encode(records), size: 492, ...more });
export const tags = {
  Menu: tag('04:a2:19:6b:c1:5e:80', [make('link', { url: 'https://example.com/menu' }), make('text', { text: 'Today’s menu' })]),
  'Wi-Fi': tag('04:3f:77:02:d8:11:90', [make('wifi', { ssid: 'Garden Room', pass: 'tomatoes42' })]),
  Poster: tag('04:5c:0e:91:aa:20:81', [{ type: 'smart-poster', bytes: encode([make('text', { text: 'Summer fair' }), make('link', { url: 'https://example.com/fair' }), { type: ':act', bytes: new Uint8Array([0]) }]) }]),
  Odd: tag('04:77:77:77:77:77:77', [{ type: ':x', bytes: utf8('?') }, make('text', { text: 'Fine' })]),
  Blank: tag('04:00:00:00:00:00:01', null),
  Small: tag('04:00:00:00:00:00:02', null, { size: 20 }),
  Locked: tag('04:00:00:00:00:00:03', [make('text', { text: 'Do not touch' })], { locked: true }),
  Flaky: tag('04:00:00:00:00:00:04', null, { lost: 1 }),
  Secure: tag('04:de:5f:1e:ac:c0:40', [make('link', { url: 'https://example.com/tag?e=EF963FF7828658A599F3041510671E88&c=94EED9EE65337086' })]),
  Bank: tag('', null, { bank: true })
};

let held = null, pending = null;
const readers = new Set();
const fail = (name, message) => new DOMException(message, name);

function read(only) {
  if (!held) return;
  for (const r of only || [...readers]) {
    if (held.bank) { r.onreadingerror?.(); continue; }
    const records = held.bytes ? decode(held.bytes) : [];
    r.onreading?.({
      serialNumber: held.serial, message: {
        records: records.map(k => ({ recordType: k.type, id: k.id, mediaType: k.mediaType ?? null, encoding: k.encoding ?? null, lang: k.lang ?? null, data: k.type === 'empty' ? null : new DataView(k.bytes.slice().buffer) }))
      }
    });
  }
}

const back = o => o.records.map(r => ({
  type: r.recordType, id: r.id, mediaType: r.mediaType, encoding: r.encoding, lang: r.lang,
  bytes: r.data == null ? new Uint8Array(0) : typeof r.data === 'string' ? utf8(r.data) : r.data.records ? encode(back(r.data)) : new Uint8Array(r.data)
}));

function push() {
  if (!held || !pending) return;
  const p = pending, bytes = encode(back(p.message).map(asWritten));
  pending = null;
  if (held.bank) return p.no(fail('NotSupportedError', 'This tag is not supported.'));
  if (held.lost) { held.lost--; held = null; mark(); return p.no(fail('NetworkError', 'Failed to write because the tag is lost: null')); }
  if (held.locked || bytes.length > held.size) return p.no(fail('NetworkError', 'Failed to write due to an IO error: null'));
  held.bytes = bytes;
  p.yes();
}

window.NDEFReader = class {
  makeReadOnly({ signal } = {}) {
    return new Promise((yes, no) => {
      const timer = setInterval(() => {
        if (!held) return;
        clearInterval(timer);
        if (held.bank || held.locked) return no(fail('NotSupportedError', 'The tag cannot be made read-only'));
        held.locked = true;
        yes();
      }, 100);
      signal?.addEventListener('abort', () => { clearInterval(timer); no(fail('AbortError', 'Stopped')); });
    });
  }
  async scan({ signal } = {}) {
    readers.add(this);
    signal?.addEventListener('abort', () => readers.delete(this));
    setTimeout(() => readers.has(this) && read([this]), 30);
  }
  write(message, { signal } = {}) {
    return new Promise((yes, no) => {
      pending = { message, yes, no };
      signal?.addEventListener('abort', () => { pending = null; no(fail('AbortError', 'Stopped')); });
      setTimeout(push, 250);
    });
  }
};

export function hold(name) { held = name ? tags[name] : null; mark(); read(); setTimeout(push, 250); }

const bar = document.createElement('div');
bar.popover = 'manual';
bar.style.cssText = 'inset:0 0 auto 0;width:auto;margin:0;border:0;padding:6px;background:#0f2c37;display:flex;gap:6px;overflow-x:auto';
const buttons = Object.keys(tags).map(name => {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => hold(held === tags[name] ? null : name);
  bar.append(b);
  return b;
});
function mark() { buttons.forEach(b => { b.style.cssText = 'min-height:36px;padding:4px 12px;flex:none;border:0;color:#0f2c37;background:' + (held === tags[b.textContent] ? '#e9ae12' : '#fff'); }); }
document.body.append(bar);
document.body.style.paddingTop = '48px';
bar.showPopover();
mark();
// A dialog makes everything outside it unclickable, so the bar moves into it while one is open.
new MutationObserver(() => { const d = document.querySelector('dialog'); (d.open ? d : document.body).append(bar); bar.showPopover(); })
  .observe(document.querySelector('dialog'), { attributes: true, attributeFilter: ['open'] });
window.__tags = { tags, hold };
