// pf-link.js — PocketForge local multiplayer connection layer.
//
// Phones in the same room pair by scanning QR codes, then talk directly over WebRTC.
// No signalling server: each guest scans once to pair with the host, and the host
// then relays the setup for every guest-to-guest link, so the room becomes a mesh.
//
// Canonical copy lives in sources/pf-link/. Each app keeps its own copy (apps are
// self-contained), so copy this file into an app folder when you use it.

export const PROTO = 1;

/* ------------------------------------------------------------------------ */
/* Small helpers                                                             */
/* ------------------------------------------------------------------------ */

class Emitter {
  constructor() { this._h = new Map(); }
  on(ev, fn) { if (!this._h.has(ev)) this._h.set(ev, new Set()); this._h.get(ev).add(fn); return () => this.off(ev, fn); }
  once(ev, fn) { const off = this.on(ev, (...a) => { off(); fn(...a); }); return off; }
  off(ev, fn) { this._h.get(ev)?.delete(fn); }
  emit(ev, ...a) { for (const fn of [...(this._h.get(ev) || [])]) { try { fn(...a); } catch (e) { console.error('[pf-link]', ev, e); } } }
}

const enc = new TextEncoder();
const dec = new TextDecoder();
const localNow = () => performance.timeOrigin + performance.now();
const randBytes = n => crypto.getRandomValues(new Uint8Array(n));
const randId = () => [...randBytes(8)].map(b => b.toString(16).padStart(2, '0')).join('');
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');

async function sha256(bytes) { return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)); }

/* ------------------------------------------------------------------------ */
/* Base45 (RFC 9285) — fits QR alphanumeric mode                             */
/* ------------------------------------------------------------------------ */

const B45 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

export function b45enc(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 2) {
    if (i + 1 < bytes.length) {
      let n = bytes[i] * 256 + bytes[i + 1];
      const c = n % 45; n = (n - c) / 45;
      const d = n % 45; const e = (n - d) / 45;
      out += B45[c] + B45[d] + B45[e];
    } else {
      const n = bytes[i];
      out += B45[n % 45] + B45[Math.floor(n / 45)];
    }
  }
  return out;
}

export function b45dec(str) {
  const v = [...str].map(ch => { const i = B45.indexOf(ch); if (i < 0) throw new Error('Not a valid code'); return i; });
  const out = [];
  for (let i = 0; i < v.length; i += 3) {
    if (i + 2 < v.length) {
      const n = v[i] + v[i + 1] * 45 + v[i + 2] * 2025;
      if (n > 65535) throw new Error('Not a valid code');
      out.push(n >> 8, n & 255);
    } else if (i + 1 < v.length) {
      const n = v[i] + v[i + 1] * 45;
      if (n > 255) throw new Error('Not a valid code');
      out.push(n);
    } else throw new Error('Not a valid code');
  }
  return new Uint8Array(out);
}

/* Base32: also fits QR alphanumeric mode, and is safe in a link (Base45 has spaces and % in it). */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function b32enc(bytes) {
  let out = '', acc = 0, bits = 0;
  for (const b of bytes) {
    acc = ((acc & 31) << 8) | b; bits += 8;
    while (bits >= 5) { bits -= 5; out += B32[(acc >> bits) & 31]; }
  }
  return bits ? out + B32[(acc << (5 - bits)) & 31] : out;
}
export function b32dec(str) {
  const out = [];
  let acc = 0, bits = 0;
  for (const ch of str) {
    const v = B32.indexOf(ch); if (v < 0) throw new Error('Not a valid code');
    acc = ((acc & 255) << 5) | v; bits += 5;
    if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); }
  }
  return new Uint8Array(out);
}

function b64uenc(bytes) {
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64udec(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}

/* ------------------------------------------------------------------------ */
/* Compact signal codec: a whole WebRTC session in ~120 bytes                */
/* ------------------------------------------------------------------------ */

const SETUPS = ['actpass', 'active', 'passive'];
const MDNS = /^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i;

function ipv6ToBytes(addr) {
  let [head, tail] = addr.split('::');
  const h = head ? head.split(':') : [];
  const t = tail !== undefined ? (tail ? tail.split(':') : []) : null;
  const groups = t === null ? h : [...h, ...Array(8 - h.length - t.length).fill('0'), ...t];
  if (groups.length !== 8) return null;
  const out = new Uint8Array(16);
  groups.forEach((g, i) => { const n = parseInt(g, 16); out[i * 2] = n >> 8; out[i * 2 + 1] = n & 255; });
  return out;
}
function bytesToIpv6(b) {
  const g = []; for (let i = 0; i < 16; i += 2) g.push(((b[i] << 8) | b[i + 1]).toString(16));
  return g.join(':');
}

/** Pull the fields pf-link needs out of a full SDP. */
export function parseSdp(sdp) {
  const lines = sdp.split(/\r?\n/);
  const get = k => lines.find(l => l.startsWith('a=' + k + ':'))?.slice(k.length + 3).trim();
  const fpLine = get('fingerprint') || '';
  const [algo, fpHex] = fpLine.split(' ');
  if ((algo || '').toLowerCase() !== 'sha-256') throw new Error('Unsupported fingerprint: ' + algo);
  const fp = Uint8Array.from(fpHex.split(':').map(h => parseInt(h, 16)));
  const cands = [];
  for (const l of lines) {
    if (!l.startsWith('a=candidate:')) continue;
    const p = l.slice(12).split(' ');
    const [, component, proto, , addr, port, , type] = p;
    if (component !== '1' || proto.toLowerCase() !== 'udp' || type !== 'host') continue;
    let c = null;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(addr)) c = { kind: 0, addr, port: +port };
    else if (MDNS.test(addr)) c = { kind: 2, addr: addr.toLowerCase(), port: +port };
    else if (addr.includes(':') && ipv6ToBytes(addr)) c = { kind: 1, addr, port: +port };
    if (c && !cands.some(x => x.addr === c.addr && x.port === c.port)) cands.push(c);
  }
  // IPv4 and mDNS first: they are what phones on one Wi-Fi or hotspot actually use.
  cands.sort((a, b) => (a.kind === 1) - (b.kind === 1));
  return { setup: get('setup') || 'actpass', ufrag: get('ice-ufrag'), pwd: get('ice-pwd'), fp, cands: cands.slice(0, 4) };
}

/** Pack a parsed session plus role and tag into bytes. */
export function packSignal({ role, setup, ufrag, pwd, fp, cands, tag }) {
  const out = [];
  out.push((1 << 4) | (role << 2) | Math.max(0, SETUPS.indexOf(setup)));
  out.push((tag >>> 24) & 255, (tag >>> 16) & 255, (tag >>> 8) & 255, tag & 255);
  for (const s of [ufrag, pwd]) { const b = enc.encode(s); out.push(b.length, ...b); }
  out.push(...fp);
  out.push(cands.length);
  for (const c of cands) {
    out.push(c.kind);
    if (c.kind === 0) out.push(...c.addr.split('.').map(Number));
    else if (c.kind === 1) out.push(...ipv6ToBytes(c.addr));
    else out.push(...c.addr.slice(0, 36).replace(/-/g, '').match(/../g).map(h => parseInt(h, 16)));
    out.push(c.port >> 8, c.port & 255);
  }
  return new Uint8Array(out);
}

export function unpackSignal(b) {
  let i = 0;
  const need = n => { if (i + n > b.length) throw new Error('Not a valid code'); };
  need(5);
  const h = b[i++];
  if ((h >> 4) !== 1) throw new Error('Not a pf-link code');
  const role = (h >> 2) & 3, setup = SETUPS[h & 3];
  const tag = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0; i += 4;
  const str = () => { need(1); const n = b[i++]; need(n); const s = dec.decode(b.subarray(i, i + n)); i += n; return s; };
  const ufrag = str(), pwd = str();
  need(33);
  const fp = b.slice(i, i + 32); i += 32;
  const n = b[i++];
  const cands = [];
  for (let k = 0; k < n; k++) {
    need(1); const kind = b[i++];
    let addr;
    if (kind === 0) { need(6); addr = [...b.subarray(i, i + 4)].join('.'); i += 4; }
    else if (kind === 1) { need(18); addr = bytesToIpv6(b.subarray(i, i + 16)); i += 16; }
    else if (kind === 2) { need(18); const x = hex(b.subarray(i, i + 16)); addr = `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}.local`; i += 16; }
    else throw new Error('Not a valid code');
    const port = (b[i] << 8) | b[i + 1]; i += 2;
    cands.push({ kind, addr, port });
  }
  return { role, setup, tag, ufrag, pwd, fp, cands };
}

/** Rebuild a full data-channel-only SDP from a compact signal. */
export function buildSdp(s) {
  const fp = [...s.fp].map(x => x.toString(16).padStart(2, '0').toUpperCase()).join(':');
  const L = [
    'v=0', 'o=- 4215775240449105457 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    'a=ice-ufrag:' + s.ufrag, 'a=ice-pwd:' + s.pwd, 'a=ice-options:trickle',
    'a=fingerprint:sha-256 ' + fp, 'a=setup:' + s.setup, 'a=mid:0',
    'a=sctp-port:5000', 'a=max-message-size:262144'
  ];
  s.cands.forEach((c, k) => L.push(`a=candidate:${k + 1} 1 udp ${2122260223 - k * 256} ${c.addr} ${c.port} typ host generation 0`));
  L.push('a=end-of-candidates');
  return L.join('\r\n') + '\r\n';
}

/* Invite links: the game's own address with the code after '#', which browsers never send to the server. */
const MARK = '#j=';
const inviteLink = (code, local) => location.origin + location.pathname.replace(/[^/]*$/, '') + (local ? '?local' : '') + MARK + code;
// Once an invite is used or given up, take it out of the address so a reload doesn't try it again.
function dropInvite() {
  if (globalThis.location?.hash.startsWith(MARK)) history.replaceState(history.state, '', location.pathname + location.search);
}

/** Turn a pairing code (invite link, QR text or copy code) back into a signal. */
export function decodeCode(code) {
  const at = code.indexOf(MARK), linked = at >= 0;
  if (linked) code = code.slice(at + MARK.length).trim();
  if (code.startsWith('LOCAL:')) {
    const [, role, tab, tag] = code.trim().split(':');
    return { local: true, role: +role, tab, tag: +tag };
  }
  if (linked) return unpackSignal(b32dec(code));
  const t = code.trim();
  const bytes = t.startsWith('pf1.') ? b64udec(t.slice(4)) : b45dec(code);
  return unpackSignal(bytes);
}

function signalCodes(sig) {
  const bytes = packSignal(sig);
  return { qr: b45enc(bytes), text: 'pf1.' + b64uenc(bytes), bytes: bytes.length };
}

/* ------------------------------------------------------------------------ */
/* Emoji confirmation code                                                   */
/* ------------------------------------------------------------------------ */

const EMOJI = ['🍎','🍌','🍇','🍉','🍒','🍋','🥕','🌽','🍄','🌵','🌻','🌲','🍀','🌙','⭐','☀️',
  '🌈','⚡','🔥','💧','❄️','🎈','🎁','🎲','🎸','🎺','🥁','🚀','🚲','⛵','🚂','🏠',
  '🐶','🐱','🦊','🐻','🐼','🐸','🐵','🐔','🐧','🐢','🐙','🦀','🐳','🦋','🐝','🦄',
  '⚽','🏀','🎯','🧩','🪁','🔔','🔑','💎','👑','🎩','👓','🧢','🧸','🪐','🍩','🍕'];

export async function emojiCode(a, b) {
  const [x, y] = [a, b].sort((p, q) => (hex(p) < hex(q) ? -1 : 1));
  const h = await sha256(new Uint8Array([...x, ...y]));
  return [0, 1, 2, 3].map(i => EMOJI[h[i] & 63]).join(' ');
}

/* ------------------------------------------------------------------------ */
/* Compression + chunking for the reliable channel                           */
/* ------------------------------------------------------------------------ */

const COMPRESS_OVER = 1024;
const CHUNK = 12 * 1024;
const HEAD = 9;

async function pipeBytes(u8, stream) {
  return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer());
}
const canGzip = typeof CompressionStream !== 'undefined';

/* ------------------------------------------------------------------------ */
/* Links: one connection to one other phone (or tab)                         */
/* ------------------------------------------------------------------------ */

class Link extends Emitter {
  constructor() { super(); this.open = false; this.closed = false; this._q = Promise.resolve(); this._rx = new Map(); this._mid = 0; }
  _opened() { if (this.open || this.closed) return; this.open = true; this.emit('open'); }
  _closed() { if (this.closed) return; this.closed = true; this.open = false; this.emit('close'); }
  // Ordered send on the reliable channel, compressing and chunking big messages.
  sendCtrl(obj) {
    this._q = this._q.then(() => this._sendCtrl(obj)).catch(e => console.warn('[pf-link] send failed', e));
    return this._q;
  }
  async _sendCtrl(obj) {
    if (this.closed) return;
    const s = JSON.stringify(obj);
    if (s.length < COMPRESS_OVER) return this._raw('ctrl', s);
    let bytes = enc.encode(s), type = 2;
    if (canGzip) { bytes = await pipeBytes(bytes, new CompressionStream('gzip')); type = 1; }
    const id = ++this._mid, per = CHUNK - HEAD, count = Math.ceil(bytes.length / per);
    for (let k = 0; k < count; k++) {
      const part = bytes.subarray(k * per, (k + 1) * per);
      const f = new Uint8Array(HEAD + part.length), dv = new DataView(f.buffer);
      dv.setUint8(0, type); dv.setUint32(1, id); dv.setUint16(5, k); dv.setUint16(7, count);
      f.set(part, HEAD);
      this._raw('ctrl', f.buffer);
    }
  }
  async _rxCtrl(data) {
    if (typeof data === 'string') return this.emit('ctrl', JSON.parse(data));
    const u8 = new Uint8Array(data), dv = new DataView(u8.buffer, u8.byteOffset);
    const type = dv.getUint8(0), id = dv.getUint32(1), k = dv.getUint16(5), count = dv.getUint16(7);
    let r = this._rx.get(id);
    if (!r) this._rx.set(id, r = { parts: new Array(count), got: 0 });
    if (!r.parts[k]) { r.parts[k] = u8.slice(HEAD); r.got++; }
    if (r.got < count) return;
    this._rx.delete(id);
    const total = r.parts.reduce((n, p) => n + p.length, 0), all = new Uint8Array(total);
    let o = 0; for (const p of r.parts) { all.set(p, o); o += p.length; }
    // Decompression is async: keep delivery in order with a receive queue.
    this._rq = (this._rq || Promise.resolve()).then(async () => {
      const bytes = type === 1 ? await pipeBytes(all, new DecompressionStream('gzip')) : all;
      this.emit('ctrl', JSON.parse(dec.decode(bytes)));
    }).catch(e => console.warn('[pf-link] bad message', e));
  }
  // Strings that arrive while a big message is still decompressing must wait their turn.
  _deliverCtrl(data) {
    if (typeof data === 'string' && this._rq) {
      this._rq = this._rq.then(() => this.emit('ctrl', JSON.parse(data)));
      return;
    }
    this._rxCtrl(data);
  }
  sendFast(buf) { this._raw('fast', buf); }
}

class RtcLink extends Link {
  constructor() {
    super();
    const pc = this.pc = new RTCPeerConnection({ iceServers: [] });
    this.ctrl = pc.createDataChannel('ctrl', { negotiated: true, id: 0 });
    this.fast = pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    for (const ch of [this.ctrl, this.fast]) ch.binaryType = 'arraybuffer';
    this.ctrl.onopen = () => this._opened();
    this.ctrl.onclose = () => this._closed();
    this.ctrl.onmessage = e => this._deliverCtrl(e.data);
    this.fast.onmessage = e => this.emit('fast', e.data);
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) this._closed(); };
  }
  _raw(ch, data) {
    const c = ch === 'ctrl' ? this.ctrl : this.fast;
    if (c.readyState === 'open') c.send(data);
  }
  async fingerprints() {
    return [parseSdp(this.pc.localDescription.sdp).fp, parseSdp(this.pc.remoteDescription.sdp).fp];
  }
  close() { try { this.pc.close(); } catch {} this._closed(); }
}

async function gatherDone(pc, ms = 2500) {
  if (pc.iceGatheringState === 'complete') return;
  await new Promise(res => {
    const t = setTimeout(res, ms);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}

/* BroadcastChannel transport: tabs on one computer act as phones. For testing. */
let hub = null;
function localHub() {
  if (hub) return hub;
  const bc = new BroadcastChannel('pf-link-local');
  hub = { bc, tab: randId(), links: new Map() };
  bc.onmessage = e => {
    const m = e.data;
    if (m.to !== hub.tab) return;
    const link = hub.links.get(m.lid + '|' + m.from);
    if (link) link._rx_local(m);
  };
  addEventListener('pagehide', () => { for (const l of hub.links.values()) l._post('sys', 'bye'); });
  return hub;
}

class LocalLink extends Link {
  constructor(peerTab, lid) {
    super();
    const h = this.h = localHub();
    this.peerTab = peerTab; this.lid = lid;
    h.links.set(lid + '|' + peerTab, this);
    this._post('sys', 'hi');
  }
  _post(ch, data) { this.h.bc.postMessage({ to: this.peerTab, from: this.h.tab, lid: this.lid, ch, data }); }
  _rx_local(m) {
    if (m.ch === 'sys') {
      if (m.data === 'hi') { if (!this.open) this._post('sys', 'hi2'); this._opened(); }
      else if (m.data === 'hi2') this._opened();
      else if (m.data === 'bye') this._closed();
      return;
    }
    if (!this.open) return;
    if (m.ch === 'ctrl') this._deliverCtrl(m.data); else this.emit('fast', m.data);
  }
  _raw(ch, data) { if (this.open) this._post(ch, data); }
  async fingerprints() { return [enc.encode(this.h.tab), enc.encode(this.peerTab)]; }
  close() { this._post('sys', 'bye'); this.h.links.delete(this.lid + '|' + this.peerTab); this._closed(); }
}

/* ------------------------------------------------------------------------ */
/* Room                                                                      */
/* ------------------------------------------------------------------------ */

const PING_MS = 2000, LOST_MS = 6000, MESH_MS = 8000;

export class Room extends Emitter {
  constructor(opts) {
    super();
    this.game = opts.game;
    this.build = opts.build || 'dev';
    this.name = opts.name || 'Player';
    this.maxPlayers = Math.min(opts.maxPlayers || 6, 8);
    this.transport = opts.transport === 'local' ? 'local' : 'rtc';
    this.autoAdmit = !!opts.autoAdmit;
    this.seat = null;
    this.hostSeat = 0;
    this.players = new Map();       // seat -> { seat, name, connected }
    this.links = new Map();         // seat -> Link (direct connections only)
    this.state = null;
    this.offset = 0;
    this.rtt = 0;
    this._seq = 0;
    this._seen = new Set();
    this._seenQ = [];
    this._commits = new Map();      // `${seat}|${key}` -> hash
    this._mine = new Map();         // key -> { secret, salt }
    this._samples = [];
    this._lastSeen = new Map();
    this._timers = [];
    this.closed = false;
  }

  get isHost() { return this.seat !== null && this.seat === this.hostSeat; }
  now() { return localNow() + this.offset; }
  roster() { return [...this.players.values()].sort((a, b) => a.seat - b.seat); }

  /* ---- sending ---- */

  _env(t, to, body) { return { v: PROTO, t, from: this.seat, to, seq: ++this._seq, at: this.now(), body }; }

  _route(env) {
    if (env.to === 'all') {
      const relay = [];
      for (const p of this.players.values()) {
        if (p.seat === this.seat || !p.connected) continue;
        const l = this.links.get(p.seat);
        if (l?.open) l.sendCtrl(env); else relay.push(p.seat);
      }
      if (relay.length && !this.isHost) this.links.get(this.hostSeat)?.sendCtrl({ ...env, relay });
      return;
    }
    const l = this.links.get(env.to);
    if (l?.open) return l.sendCtrl(env);
    if (!this.isHost) this.links.get(this.hostSeat)?.sendCtrl(env);
  }

  /** Send any JSON value to one player. */
  send(to, data) { this._route(this._env('msg', to, data)); }
  /** Send any JSON value to everyone else. */
  broadcast(data) { this._route(this._env('msg', 'all', data)); }

  /** Fast, unreliable send: ArrayBuffer / typed array, or a small JSON value. */
  sendFast(to, data) { this._fast(1 << to, data); }
  broadcastFast(data) {
    let mask = 0; for (const p of this.players.values()) if (p.seat !== this.seat && p.connected) mask |= 1 << p.seat;
    this._fast(mask, data);
  }
  _fast(mask, data, from = this.seat, flagsIn) {
    let payload, flags = flagsIn ?? 0;
    if (flagsIn !== undefined) payload = data;
    else if (data instanceof ArrayBuffer) payload = new Uint8Array(data);
    else if (ArrayBuffer.isView(data)) payload = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    else { payload = enc.encode(JSON.stringify(data)); flags = 1; }
    let viaHost = 0;
    for (let s = 0; s < 8; s++) {
      if (!(mask & (1 << s)) || s === this.seat) continue;
      const l = this.links.get(s);
      if (l?.open) l.sendFast(this._fastFrame(from, 1 << s, flags, payload));
      else viaHost |= 1 << s;
    }
    if (viaHost && !this.isHost) this.links.get(this.hostSeat)?.sendFast(this._fastFrame(from, viaHost, flags, payload));
  }
  _fastFrame(from, mask, flags, payload) {
    const f = new Uint8Array(3 + payload.length);
    f[0] = from; f[1] = mask; f[2] = flags; f.set(payload, 3);
    return f.buffer;
  }
  _onFast(buf) {
    const u8 = new Uint8Array(buf), from = u8[0], mask = u8[1], flags = u8[2], payload = u8.slice(3);
    if (this.isHost) {
      const fwd = mask & ~(1 << this.seat);
      if (fwd) this._fast(fwd, payload, from, flags);
    }
    if (!(mask & (1 << this.seat))) return;
    this.emit('fast', from, flags & 1 ? JSON.parse(dec.decode(payload)) : payload.buffer);
  }

  /* ---- receiving ---- */

  _attach(seat, link) {
    this.links.set(seat, link);
    link.on('ctrl', env => this._onEnv(env, seat));
    link.on('fast', buf => this._onFast(buf));
    link.on('close', () => { if (this.links.get(seat) === link) { this.links.delete(seat); this._linkLost(seat); } });
    this._lastSeen.set(seat, localNow());
  }

  _onEnv(env, via) {
    this._lastSeen.set(via, localNow());
    if (env.v !== PROTO && env.t !== '$hello') return;
    if (env.to !== 'all' && env.to !== this.seat) {
      if (this.isHost) this._route(env);
      return;
    }
    if (env.to === 'all') {
      const key = env.from + ':' + env.seq;
      if (this._seen.has(key)) return;
      this._seen.add(key); this._seenQ.push(key);
      if (this._seenQ.length > 1000) this._seen.delete(this._seenQ.shift());
      if (this.isHost && env.relay) {
        for (const s of env.relay) if (s !== this.seat) this.links.get(s)?.sendCtrl({ ...env, relay: undefined, to: 'all' });
      }
    }
    const b = env.body;
    switch (env.t) {
      case 'msg': return this.emit('message', env.from, b, env);
      case '$ping': return this.links.get(via)?.sendCtrl(this._env('$pong', via, { t0: b.t0, th: this.now() }));
      case '$pong': return this._onPong(b);
      case '$state': this.state = b; return this.emit('state', b);
      case '$roster': return this._onRoster(b);
      case '$link': return this._startMesh(b.peer);
      case '$sig': return this._onSig(env.from, b);
      case '$newhost': return this._onNewHost(b.seat);
      case '$commit': this._commits.set(env.from + '|' + b.key, b.hash); return this.emit('commit', env.from, b.key);
      case '$reveal': return this._onReveal(env.from, b);
      case '$bye': { const p = this.players.get(env.from); if (p) p.left = true; this.links.get(env.from)?.close(); return; }
    }
  }

  /* ---- clock sync + heartbeat ---- */

  _startTimers() {
    this._timers.push(setInterval(() => {
      if (this.closed) return;
      if (!this.isHost) this.links.get(this.hostSeat)?.sendCtrl(this._env('$ping', this.hostSeat, { t0: localNow() }));
      const t = localNow();
      for (const [seat, l] of this.links) {
        const watch = this.isHost || seat === this.hostSeat;
        if (watch && t - (this._lastSeen.get(seat) || t) > LOST_MS) l.close();
      }
    }, PING_MS));
  }
  _onPong({ t0, th }) {
    const t1 = localNow(), rtt = t1 - t0;
    this._samples.push({ rtt, off: th - (t0 + t1) / 2 });
    if (this._samples.length > 8) this._samples.shift();
    const best = this._samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
    this.offset = best.off; this.rtt = best.rtt;
  }

  /* ---- roster, mesh, migration ---- */

  _onRoster({ players, hostSeat }) {
    for (const p of players) {
      const mine = this.players.get(p.seat);
      this.players.set(p.seat, { ...mine, ...p });
    }
    this.hostSeat = hostSeat;
    this.emit('roster', this.roster());
  }
  _sendRoster() {
    if (!this.isHost) return;
    const body = { players: this.roster().map(({ seat, name, connected }) => ({ seat, name, connected })), hostSeat: this.hostSeat };
    this._route(this._env('$roster', 'all', body));
    this.emit('roster', this.roster());
  }

  // Offerer side of a guest-to-guest link, set up through the host.
  _startMesh(peer) {
    if (peer === this.seat || this.links.get(peer)?.open) return;
    const pend = this._mesh || (this._mesh = new Map());
    if (this.transport === 'local') {
      const lid = 'mesh-' + randId();
      pend.set(peer, { lid });
      this._route(this._env('$sig', peer, { kind: 'local', tab: localHub().tab, lid }));
      return;
    }
    const link = new RtcLink();
    pend.set(peer, { link });
    this._meshWatch(peer, link);
    link.pc.onicecandidate = e => { if (e.candidate) this._route(this._env('$sig', peer, { kind: 'cand', c: e.candidate.toJSON() })); };
    link.pc.createOffer().then(o => link.pc.setLocalDescription(o)).then(() => {
      this._route(this._env('$sig', peer, { kind: 'offer', sdp: link.pc.localDescription.sdp }));
    });
  }
  _meshWatch(peer, link) {
    link.once('open', () => { this._mesh?.delete(peer); this._attach(peer, link); const p = this.players.get(peer); if (p) p.direct = true; this.emit('mesh', peer, true); });
    setTimeout(() => {
      if (!link.open && this._mesh?.get(peer)?.link === link) {
        this._mesh.delete(peer); link.close();
        this.emit('mesh', peer, false); // that pair keeps relaying through the host
      }
    }, MESH_MS);
  }
  async _onSig(from, b) {
    const pend = this._mesh || (this._mesh = new Map());
    if (b.kind === 'local') {
      const link = new LocalLink(b.tab, b.lid);
      this._meshWatch(from, link);
      pend.set(from, { link });
      this._route(this._env('$sig', from, { kind: 'local-ok', tab: localHub().tab, lid: b.lid }));
      return;
    }
    if (b.kind === 'local-ok') {
      const p = pend.get(from); if (!p || p.lid !== b.lid) return;
      const link = new LocalLink(b.tab, b.lid);
      pend.set(from, { link });
      this._meshWatch(from, link);
      return;
    }
    if (b.kind === 'offer') {
      const link = new RtcLink();
      pend.set(from, { link, cands: [] });
      this._meshWatch(from, link);
      link.pc.onicecandidate = e => { if (e.candidate) this._route(this._env('$sig', from, { kind: 'cand', c: e.candidate.toJSON() })); };
      await link.pc.setRemoteDescription({ type: 'offer', sdp: b.sdp });
      await link.pc.setLocalDescription(await link.pc.createAnswer());
      this._route(this._env('$sig', from, { kind: 'answer', sdp: link.pc.localDescription.sdp }));
      for (const c of pend.get(from)?.cands || []) link.pc.addIceCandidate(c).catch(() => {});
      return;
    }
    const p = pend.get(from); if (!p || !p.link.pc) return;
    if (b.kind === 'answer') {
      await p.link.pc.setRemoteDescription({ type: 'answer', sdp: b.sdp });
      for (const c of p.cands || []) p.link.pc.addIceCandidate(c).catch(() => {});
    } else if (b.kind === 'cand') {
      if (p.link.pc.remoteDescription) p.link.pc.addIceCandidate(b.c).catch(() => {});
      else (p.cands || (p.cands = [])).push(b.c);
    }
  }

  _linkLost(seat) {
    if (this.closed) return;
    const p = this.players.get(seat);
    if (this.isHost) {
      if (p) { p.connected = false; p.direct = false; }
      this.emit('lost', seat);
      this._sendRoster();
    } else if (seat === this.hostSeat) {
      this._hostLost();
    } else {
      if (p) p.direct = false;
      this.emit('mesh', seat, false);
    }
  }

  // The host is gone: the lowest remaining seat takes over, keeping the latest state.
  _hostLost() {
    const old = this.hostSeat;
    const oldP = this.players.get(old);
    if (oldP) oldP.connected = false;
    const alive = this.roster().filter(p => p.connected && p.seat !== old && !p.left);
    if (alive.length < 2) return this._end('host-lost'); // nobody left to play with
    const next = alive[0].seat;
    if (next !== this.seat && !this.links.get(next)?.open) return this._end('host-lost');
    this.hostSeat = next;
    this._samples = []; this.offset = next === this.seat ? 0 : this.offset;
    this.emit('host-changed', next, old);
    if (this.isHost) {
      for (const s of this.links.keys()) this._lastSeen.set(s, localNow());
      for (const p of this.players.values()) if (p.seat !== this.seat && !this.links.get(p.seat)?.open) p.connected = false;
      for (const l of this.links.values()) l.sendCtrl(this._env('$newhost', 'all', { seat: this.seat }));
      this._sendRoster();
    }
  }
  _onNewHost(seat) {
    if (seat === this.hostSeat) return;
    const old = this.hostSeat;
    this.hostSeat = seat;
    this.emit('host-changed', seat, old);
  }
  _end(reason) { this.closed = true; this._timers.forEach(clearInterval); this.emit('closed', reason); }

  /** Host only: share the authoritative game state. Guests keep the latest copy for host migration. */
  setState(state) {
    if (!this.isHost) throw new Error('Only the host sets state');
    this.state = state;
    this._route(this._env('$state', 'all', state));
  }

  /* ---- commit-reveal ---- */

  async commit(key, secret) {
    const salt = hex(randBytes(16));
    const hash = hex(await sha256(enc.encode(JSON.stringify(secret) + salt)));
    this._mine.set(key, { secret, salt });
    this._route(this._env('$commit', 'all', { key, hash }));
    return hash;
  }
  reveal(key) {
    const m = this._mine.get(key);
    if (!m) throw new Error('Nothing committed for ' + key);
    this._route(this._env('$reveal', 'all', { key, ...m }));
  }
  async _onReveal(from, { key, secret, salt }) {
    const want = this._commits.get(from + '|' + key);
    const got = hex(await sha256(enc.encode(JSON.stringify(secret) + salt)));
    this.emit('reveal', from, key, secret, want === got);
  }

  /**
   * Make a pairing invite. Show `qr` as a QR code (or `text` to copy). `qr` is a link that
   * opens this game, so any camera app can read it;
   * pass the guest's reply code to `accept()`.
   */
  async invite() {
    if (!this.isHost) throw new Error('Only the host can invite');
    const tag = crypto.getRandomValues(new Uint32Array(1))[0];
    let link, codes;
    if (this.transport === 'local') {
      const t = 'LOCAL:0:' + localHub().tab + ':' + tag;
      codes = { qr: inviteLink(t, true), text: t };
    } else {
      link = new RtcLink();
      await link.pc.setLocalDescription(await link.pc.createOffer());
      await gatherDone(link.pc);
      const info = parseSdp(link.pc.localDescription.sdp);
      codes = signalCodes({ ...info, role: 0, tag });
      codes.qr = inviteLink(b32enc(packSignal({ ...info, role: 0, tag })));
      codes.candidates = info.cands.length;
    }
    let accepted = false;
    const inv = {
      ...codes,
      accept: async code => {
        const sig = decodeCode(code);
        if (sig.role !== 1) throw new Error('That is an invite, not a reply code');
        if (sig.tag !== tag) throw new Error('That reply is for a different invite');
        accepted = true;
        if (sig.local) link = new LocalLink(sig.tab, 'inv-' + tag);
        else await link.pc.setRemoteDescription({ type: 'answer', sdp: buildSdp(sig) });
        this._pending(link);
        return new Promise((res, rej) => {
          const t = setTimeout(() => rej(new Error('No connection. Are both phones on the same Wi-Fi?')), 10000);
          link.once('open', () => { clearTimeout(t); res(); });
        });
      },
      // Cancelling an invite that someone already used must not drop them.
      cancel: () => { if (!accepted) link?.close(); }
    };
    return inv;
  }

  _pending(link) {
    link.once('ctrl', async env => {
      if (env.t !== '$hello') return link.close();
      const h = env.body;
      const reject = reason => { link.sendCtrl({ v: PROTO, t: '$reject', body: { reason, build: this.build } }); setTimeout(() => link.close(), 300); };
      if (h.proto !== PROTO || h.game !== this.game || h.build !== this.build) {
        this.emit('version-mismatch', h);
        return reject('version');
      }
      let seat = null;
      const old = h.rejoin && h.rejoin.sessionId === this.sessionId ? this.players.get(h.rejoin.seat) : null;
      if (old && !old.connected) seat = old.seat;
      else {
        for (let s = 1; s < this.maxPlayers; s++) if (!this.players.has(s)) { seat = s; break; }
      }
      if (seat === null) return reject('full');
      const [a, b] = await link.fingerprints();
      const emoji = await emojiCode(a, b);
      const admit = () => this._admit(link, seat, h, !!old);
      if (this.autoAdmit) return admit();
      this.emit('request', { name: h.name, emoji, rejoin: !!old, admit, reject: () => reject('declined') });
    });
  }

  _admit(link, seat, hello, rejoin) {
    this.players.set(seat, { seat, name: hello.name, connected: true, direct: true });
    this._attach(seat, link);
    link.sendCtrl(this._env('$welcome', seat, {
      seat, sessionId: this.sessionId, hostSeat: this.hostSeat, state: this.state,
      players: this.roster().map(({ seat, name, connected }) => ({ seat, name, connected }))
    }));
    this._sendRoster();
    // Tell every other connected guest to open a direct link to the newcomer.
    for (const p of this.players.values()) {
      if (p.seat === this.seat || p.seat === seat || !p.connected) continue;
      this.links.get(p.seat)?.sendCtrl(this._env('$link', p.seat, { peer: seat }));
    }
    this.emit(rejoin ? 'rejoined' : 'joined', seat, hello.name);
  }

  /** Leave the room cleanly. */
  leave() {
    dropInvite();
    this._route(this._env('$bye', 'all', {}));
    setTimeout(() => { for (const l of this.links.values()) l.close(); this._end('left'); }, 100);
  }
}

/* ------------------------------------------------------------------------ */
/* Host side                                                                 */
/* ------------------------------------------------------------------------ */

export class HostRoom extends Room {
  constructor(opts) {
    super(opts);
    this.seat = 0; this.hostSeat = 0;
    this.sessionId = randId();
    this.players.set(0, { seat: 0, name: this.name, connected: true });
    this._startTimers();
  }

}

/* ------------------------------------------------------------------------ */
/* Guest side                                                                */
/* ------------------------------------------------------------------------ */

export class GuestRoom extends Room {
  constructor(opts) { super(opts); this.rejoin = opts.rejoin || null; }

  /** Read the host's invite code. Returns the reply codes to show the host. */
  async answer(code) {
    let sig;
    try {
      sig = decodeCode(code);
      if (sig.role !== 0) throw new Error('That is a reply code. Scan the host’s invite instead');
    } catch (e) { dropInvite(); throw e; }
    let link, codes;
    if (sig.local) {
      this.transport = 'local';
      link = new LocalLink(sig.tab, 'inv-' + sig.tag);
      const t = 'LOCAL:1:' + localHub().tab + ':' + sig.tag;
      codes = { qr: t, text: t };
    } else {
      link = new RtcLink();
      await link.pc.setRemoteDescription({ type: 'offer', sdp: buildSdp(sig) });
      await link.pc.setLocalDescription(await link.pc.createAnswer());
      await gatherDone(link.pc);
      const info = parseSdp(link.pc.localDescription.sdp);
      codes = signalCodes({ ...info, role: 1, tag: sig.tag });
    }
    link.once('open', async () => {
      dropInvite();
      const [a, b] = await link.fingerprints();
      this.emoji = await emojiCode(a, b);
      this.emit('paired', this.emoji);
      link.sendCtrl({ v: PROTO, t: '$hello', body: { proto: PROTO, game: this.game, build: this.build, name: this.name, rejoin: this.rejoin } });
    });
    link.once('ctrl', env => {
      if (env.t === '$reject') { this.emit('rejected', env.body.reason, env.body); return; }
      if (env.t !== '$welcome') return;
      const w = env.body;
      this.seat = w.seat; this.hostSeat = w.hostSeat; this.sessionId = w.sessionId; this.state = w.state;
      for (const p of w.players) this.players.set(p.seat, p);
      this._attach(w.hostSeat, link);
      this._startTimers();
      this.links.get(w.hostSeat).sendCtrl(this._env('$ping', w.hostSeat, { t0: localNow() }));
      this.emit('welcome', { seat: w.seat, sessionId: w.sessionId, state: w.state });
      this.emit('roster', this.roster());
    });
    this._inviteLink = link;
    return codes;
  }
}

/* ------------------------------------------------------------------------ */
/* Public entry points                                                       */
/* ------------------------------------------------------------------------ */

export const PfLink = {
  host: opts => new HostRoom(opts),
  guest: opts => new GuestRoom(opts),

  /** Call once at startup. Returns the invite this page was opened with, to pass to `answer()`, or null. */
  openedInvite() {
    const here = () => location.hash.startsWith(MARK);
    // An installed game that is already open gets a new link as a hash change only, so start again with it.
    addEventListener('hashchange', () => { if (here()) location.reload(); });
    return here() ? location.href : null;
  },

  /** Keep the screen on while playing. Returns a function that releases it. */
  async keepAwake() {
    let lock = null, on = true;
    const get = async () => { try { if (on && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch {} };
    const vis = () => get();
    document.addEventListener('visibilitychange', vis);
    await get();
    return () => { on = false; document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}); };
  },

  /** Remember this tab's seat so it can rejoin the same seat after a reload. */
  saveSession(game, s) { try { sessionStorage.setItem('pf-link:' + game, JSON.stringify(s)); } catch {} },
  loadSession(game) { try { return JSON.parse(sessionStorage.getItem('pf-link:' + game)); } catch { return null; } }
};

export default PfLink;
