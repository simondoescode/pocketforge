// The link between a phone and a computer.
//
// The computer makes a random secret and shows it as a QR code. The phone scans it, and both sides find each
// other through the PeerJS introduction server, which only sees a hash of the secret. Notes then go straight
// between the two over WebRTC, encrypted again with a key made from the secret, so whoever runs that server
// can't read them or pretend to be either side.
import { Peer } from './vendor/peerjs.mjs';
import { Emitter } from './store.js';
import { toText, fromText } from './pics.js';

const PART = 14000, QUIET = 11000, MAX = 64e6;
const enc = new TextEncoder(), dec = new TextDecoder();
const rand = n => crypto.getRandomValues(new Uint8Array(n));

export const newCode = () => 'PN1.' + btoa(String.fromCharCode(...rand(16))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const isCode = s => /^PN1\.[\w-]{22}$/.test(s);

async function peerId(code) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('pocket-notes id ' + code)));
  return 'pocket-notes-' + [...h.subarray(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function options() {
  const o = { debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } };
  // For tests on this computer only: ?broker=9000 uses a local PeerJS server.
  const port = new URLSearchParams(location.search).get('broker');
  if (port && ['localhost', '127.0.0.1'].includes(location.hostname)) Object.assign(o, { host: 'localhost', port: +port, path: '/', secure: false });
  return o;
}

/** One encrypted connection. Emits 'ready', 'msg' and 'end'. */
class Wire extends Emitter {
  #conn; #code; #side; #key; #mine = rand(16); #out = 0; #in = 0; #rx = Promise.resolve(); #tx = Promise.resolve(); #parts = []; #size = 0;
  ready = false; ended = false; heard = Date.now();

  constructor(conn, code, side) {
    super();
    this.#conn = conn; this.#code = code; this.#side = side;
    const hello = () => conn.send(this.#mine.slice().buffer);
    if (conn.open) hello(); else conn.on('open', hello);
    conn.on('data', d => { this.#rx = this.#rx.then(() => this.#read(d)).catch(() => this.close()); });
    conn.on('close', () => this.close());
    conn.on('error', () => this.close());
    setTimeout(() => { if (!this.ready) this.close(); }, 20000);
  }
  #iv(side, n) { const iv = new Uint8Array(12); iv[0] = side; new DataView(iv.buffer).setUint32(8, n); return iv; }
  async #read(d) {
    if (this.ended) return;
    const u8 = d instanceof Blob ? new Uint8Array(await d.arrayBuffer()) : new Uint8Array(d.buffer || d, d.byteOffset || 0, d.byteLength);
    if (!this.#key) {
      if (u8.length !== 16) throw new Error('hello');
      const salt = new Uint8Array(32);
      salt.set(this.#side ? u8 : this.#mine, 0); salt.set(this.#side ? this.#mine : u8, 16);
      const base = await crypto.subtle.importKey('raw', enc.encode(this.#code), 'HKDF', false, ['deriveKey']);
      this.#key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode('pocket-notes 1') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      return this.send({ t: 'hi' });
    }
    const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.#iv(1 - this.#side, this.#in++) }, this.#key, u8));
    this.heard = Date.now();
    this.#parts.push(p.subarray(1)); this.#size += p.length;
    if (this.#size > MAX) throw new Error('too big');
    if (!p[0]) return;
    const all = new Uint8Array(this.#parts.reduce((n, x) => n + x.length, 0));
    let o = 0; for (const x of this.#parts) { all.set(x, o); o += x.length; }
    this.#parts = []; this.#size = 0;
    const m = JSON.parse(dec.decode(all));
    if (!this.ready) { this.ready = true; this.emit('ready'); }   // it could read ours and we can read theirs
    if (m.t === 'ping') this.send({ t: 'pong' });
    else if (m.t !== 'hi' && m.t !== 'pong') this.emit('msg', m);
  }
  send(m) {
    return this.#tx = this.#tx.then(async () => {
      const b = enc.encode(JSON.stringify(m));
      for (let i = 0; i < b.length; i += PART) {
        if (this.ended) return;
        const end = i + PART >= b.length, p = new Uint8Array(1 + Math.min(PART, b.length - i));
        p[0] = +end; p.set(b.subarray(i, i + PART), 1);
        const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: this.#iv(this.#side, this.#out++) }, this.#key, p);
        while (!this.ended && this.#conn.dataChannel?.bufferedAmount > 1e6) await new Promise(r => setTimeout(r, 20));
        if (!this.ended) this.#conn.send(sealed);
      }
    }).catch(() => this.close());
  }
  close() { if (this.ended) return; this.ended = true; try { this.#conn.close(); } catch {} this.emit('end'); }
}

/** Shared by both sides. Emits 'up', 'down', 'msg', 'bye' and 'state'. */
class Side extends Emitter {
  state = 'off'; wire = null;
  constructor(code) { super(); this.code = code; }
  get up() { return !!this.wire?.ready && !this.wire.ended; }
  set(s) { if (s !== this.state) { this.state = s; this.emit('state', s); } }
  send(m) { return this.up ? this.wire.send(m) : Promise.resolve(); }
  use(wire) {
    const old = this.wire; this.wire = wire; old?.close();
    wire.on('msg', m => { if (m.t === 'bye') { this.stop(); this.emit('bye'); } else this.emit('msg', m); });
    this.set('up'); this.emit('up');
  }
  /** End for good, and tell the other side. */
  async leave() { this.leaving = true; if (this.up) { this.send({ t: 'bye' }); await Promise.race([this.wire.send({ t: 'pong' }), new Promise(r => setTimeout(r, 500))]); await new Promise(r => setTimeout(r, 150)); } this.stop(); }
}

/** The computer: waits under an address made from the code. */
export class Computer extends Side {
  #peer; #t; #watch;
  async start() {
    this.id = await peerId(this.code);
    this.set('starting'); this.#open();
    this.#watch = setInterval(() => { if (!this.up) return; if (Date.now() - this.wire.heard > QUIET) this.wire.close(); else this.send({ t: 'ping' }); }, 3000);   // so the phone hears something while it is busy sending a picture
    return this;
  }
  #open() {
    if (this.stopped) return;
    const peer = this.#peer = new Peer(this.id, options());
    const again = ms => { if (this.#peer !== peer || this.stopped) return; clearTimeout(this.#t); this.#t = setTimeout(() => { peer.destroy(); this.#open(); }, ms); };
    peer.on('open', () => { if (!this.up) this.set('waiting'); });
    peer.on('connection', conn => {
      const w = new Wire(conn, this.code, 0);
      w.on('ready', () => {
        w.on('end', () => { if (this.wire === w && !this.stopped) { this.set('lost'); this.emit('down'); } });
        this.use(w);
      });
    });
    // While a phone is connected the introduction server isn't needed, so don't break a good link to get back to it.
    const lost = () => { if (this.#peer !== peer || this.stopped) return; if (this.up) { clearTimeout(this.#t); this.#t = setTimeout(lost, 3000); return; } if (this.state !== 'lost') this.set('offline'); again(2500); };
    peer.on('disconnected', lost);
    peer.on('error', e => { if (['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id'].includes(e.type)) lost(); });
  }
  stop() { this.stopped = true; clearInterval(this.#watch); clearTimeout(this.#t); this.wire?.close(); this.#peer?.destroy(); this.set('off'); }
}

/** The phone: calls the computer, and calls back after the screen has been locked. */
export class Phone extends Side {
  #peer; #t; #beat; #try = 0;
  tries = 0;
  async start() {
    this.id = await peerId(this.code);
    this.see = () => { if (document.visibilityState === 'visible' && (!this.up || Date.now() - this.wire.heard > 5000)) this.call(); };
    document.addEventListener('visibilitychange', this.see);
    addEventListener('online', this.see);
    this.#beat = setInterval(() => {
      if (!this.up) return;
      if (Date.now() - this.wire.heard > QUIET) this.wire.close(); else this.send({ t: 'ping' });
    }, 3000);
    this.call();
    return this;
  }
  call() {
    if (this.stopped) return;
    const turn = ++this.#try;   // first, so closing the old link below doesn't count as a failure of this call
    clearTimeout(this.#t); this.wire?.close(); this.#peer?.destroy();
    this.set('calling');
    const peer = this.#peer = new Peer('pocket-notes-p' + [...rand(12)].map(b => b.toString(16).padStart(2, '0')).join(''), options());
    const fail = why => {
      if (turn !== this.#try || this.stopped || this.leaving) return;
      this.why = why; this.tries++; this.set('retry'); this.emit('retry');
      clearTimeout(this.#t);
      if (document.visibilityState === 'visible') this.#t = setTimeout(() => this.call(), Math.min(2000 + this.tries * 500, 8000));
    };
    peer.on('open', () => {
      if (turn !== this.#try) return;
      const w = new Wire(peer.connect(this.id, { serialization: 'raw', reliable: true }), this.code, 1);
      w.on('ready', () => { if (turn !== this.#try || this.stopped) return w.close(); this.tries = 0; this.use(w); });
      w.on('end', () => { if (turn === this.#try) { if (this.wire === w) this.emit('down'); fail('lost'); } });
    });
    peer.on('error', e => {
      if (this.up) return;
      fail(e.type === 'peer-unavailable' ? 'gone' : ['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type) ? 'offline' : 'lost');
    });
  }
  stop() {
    this.stopped = true; clearInterval(this.#beat); clearTimeout(this.#t);
    document.removeEventListener('visibilitychange', this.see); removeEventListener('online', this.see);
    this.wire?.close(); this.#peer?.destroy(); this.set('off');
  }
}

/** On the phone: answer a connected computer from the notes on this device. */
export function serve(link, store) {
  const who = 'computer-' + link.id.slice(-8), soon = new Map();
  const tell = id => { soon.delete(id); link.send({ t: 'note', id, note: store.notes.get(id) || null }); };
  const off = [
    link.on('up', () => {
      const all = [...store.notes.values()];
      let list = [], size = 0;
      const push = done => { link.send({ t: 'notes', list, done }); list = []; size = 0; };
      for (const n of all) { list.push(n); size += n.text.length; if (size > 2e5) push(false); }
      push(true);
      let words = [], long = 0;
      const say = () => { if (words.length) link.send({ t: 'words', list: words }); words = []; long = 0; };
      for (const w of store.words) { words.push(w); long += w[1].length; if (long > 2e5) say(); }
      say();
    }),
    link.on('msg', async m => {
      if (['pic', 'addpic', 'setwords'].includes(m.t) && !(typeof m.id === 'string' && /^[\w-]{1,64}$/.test(m.id))) return;
      if (m.t === 'pic') {
        const b = await store.picture(m.id, m.size).catch(() => null);
        return link.send({ t: 'pic', id: m.id, size: m.size, type: b?.type, data: b ? await toText(b) : null });
      }
      if (m.t === 'setwords') return store.setWords(m.id, m.text).catch(console.error);
      if (m.t === 'addpic') {
        try { await store.addPicture(m.id, { blob: fromText(m.data, m.type), thumb: m.small ? fromText(m.small, 'image/jpeg') : null }); link.send({ t: 'picok', id: m.id }); }
        catch (e) { console.error(e); store.emit('trouble'); link.send({ t: 'picno', id: m.id }); }
        return;
      }
      if (m.t !== 'op' || typeof m.op?.id !== 'string' || !/^[\w-]{1,64}$/.test(m.op.id)) return;
      try { link.send({ t: 'ack', id: m.op.id, note: await store.apply(m.op, who) }); }
      catch (e) { console.error(e); store.emit('trouble'); link.send({ t: 'nack', id: m.op.id }); }
    }),
    store.on('words', id => link.send({ t: 'words', list: [[id, store.words.get(id)]] })),
    store.on('change', id => { if (!soon.has(id)) soon.set(id, setTimeout(tell, 200, id)); })
  ];
  return () => { off.forEach(f => f()); soon.forEach(clearTimeout); };
}
