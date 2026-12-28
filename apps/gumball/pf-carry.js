// pf-carry.js: joins a pf-link room with one scan when there's internet.
//
// Phone 2 scans the host's invite as usual. Instead of the host scanning a reply back, this carries
// the reply through PeerJS's free public introduction server. Without internet nothing is lost:
// the reply is still there to scan.
//
// The server can't read or change a reply. It is encrypted with a key made from the invite's
// password, which only someone who saw the QR code has. Games never go through the server.
//
// Canonical copy lives in sources/pf-link/. It needs vendor/peerjs.mjs beside it.
import { decodeCode } from './pf-link.js';

const enc = new TextEncoder(), dec = new TextDecoder();
const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');
const b64 = u8 => btoa(String.fromCharCode(...u8));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

// Both phones work out the same meeting place and key from the invite.
async function meeting(invite) {
  const { tag, ufrag, pwd } = decodeCode(invite), seed = [tag, ufrag, pwd].join(' ');
  return {
    id: 'pocketforge-' + hex(await digest('pf-carry id ' + seed)).slice(0, 32),
    key: await crypto.subtle.importKey('raw', await digest('pf-carry key ' + seed), 'AES-GCM', false, ['encrypt', 'decrypt'])
  };
}

async function newPeer(id) {
  const { Peer } = await import('./vendor/peerjs.mjs');
  const o = { debug: 0, config: { iceServers: [] } };
  // Tests on this computer only: ?broker=9000 uses a local PeerJS server.
  const port = new URLSearchParams(location.search).get('broker');
  if (port && ['localhost', '127.0.0.1'].includes(location.hostname)) Object.assign(o, { host: '127.0.0.1', port: +port, path: '/', secure: false });
  return new Peer(id, o);
}

/**
 * Host: wait for the reply to this invite. `ready` resolves true once phones can reach us, or false
 * within 3 seconds if they can't. Calls onReply(code) once.
 */
export function wait(invite, onReply) {
  let peer, stopped = false, got = false;
  const stop = () => { stopped = true; peer?.destroy(); };
  const ready = new Promise(res => {
    if (navigator.onLine === false) return res(false);
    setTimeout(res, 3000, false);
    (async () => {
      const m = await meeting(invite);
      peer = await newPeer(m.id);
      if (stopped) return peer.destroy();
      peer.on('open', () => res(true));
      peer.on('error', () => res(false));
      peer.on('disconnected', () => setTimeout(() => { if (!stopped && !peer.destroyed) peer.reconnect(); }, 1500));
      peer.on('connection', async conn => {
        try {
          const raw = unb64(conn.metadata.r);
          const code = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.subarray(0, 12) }, m.key, raw.subarray(12)));
          if (got || stopped) return;
          got = true; onReply(code);
        } catch { /* not a reply to this invite */ } finally { setTimeout(() => conn.close(), 500); }
      });
    })().catch(() => res(false));
  });
  return { ready, stop };
}

/** Guest: send the reply. Calls onFail() once if it can't get there. Returns a stop function. */
export function send(invite, reply, onFail) {
  let peer, done = false;
  const stop = () => { done = true; peer?.destroy(); };
  const fail = () => { if (!done) { stop(); onFail?.(); } };
  if (navigator.onLine === false) { queueMicrotask(fail); return stop; }
  (async () => {
    const m = await meeting(invite), iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, m.key, enc.encode(reply)));
    peer = await newPeer('pocketforge-g' + hex(crypto.getRandomValues(new Uint8Array(12))));
    if (done) return peer.destroy();
    peer.on('open', () => peer.connect(m.id, { metadata: { r: b64(new Uint8Array([...iv, ...sealed])) }, serialization: 'raw' }));
    peer.on('error', fail);
  })().catch(fail);
  return stop;
}

export default { wait, send };
