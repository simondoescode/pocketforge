// Two-phone test: can phones connect when the pairing details go through a relay
// (one scan, no camera permission)? PeerJS's public introduction service stands in for the doorbell.
import PfLink, { decodeCode } from './pf-link.js';
import qrcode from './qrcode.mjs';

const GAME = 'link-test', BUILD = 'link-test-3';
const $ = id => document.getElementById(id);
const show = (id, on = true) => { $(id).hidden = !on; };
const query = new URLSearchParams(location.search);
// Local tests only: ?relay=<port> uses a PeerJS server on this computer.
const RELAY = location.hostname === 'localhost' && /^\d+$/.test(query.get('relay') || '')
  ? `ws://localhost:${query.get('relay')}` : 'wss://0.peerjs.com';
const me = [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');
let topic = (location.hash.match(/^#r=([a-z0-9]{16})$/) || [])[1];
const isHost = !topic;
let source, camera = false, stream, room, attempt = 0, record = {};

function status(text, cls = '') { $('status').textContent = text; $('status').className = cls; }

/* ---- relay: PeerJS's introduction service, used for the introduction only ---- */
const TYPES = { knock: 'OFFER', invite: 'OFFER', reply: 'ANSWER' };
const myId = () => isHost ? 'pf' + topic : 'pfg' + me;
let beat;
function post(m) {
  if (source?.readyState !== WebSocket.OPEN) throw new Error('relay not connected');
  source.send(JSON.stringify({ type: TYPES[m.t], dst: m.to || 'pf' + topic, payload: m }));
}
function listen(onMsg) {
  if (source) { source.onclose = null; source.close(); }
  clearInterval(beat);
  return new Promise((res, rej) => {
    let ready = false;
    const t = setTimeout(() => rej(new Error('relay timeout')), 10000);
    const connect = () => {
      const ws = source = new WebSocket(`${RELAY}/peerjs?key=peerjs&id=${myId()}&token=${me}&version=1.5.5`);
      ws.onclose = e => {
        if (source !== ws) return;
        if (ready) setTimeout(() => { if (source === ws) connect(); }, 1000);   // dropped: listen again
        else { clearTimeout(t); rej(new Error('relay socket closed ' + e.code)); }
      };
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.type === 'OPEN') { ready = true; clearTimeout(t); res(); return; }
        if (m.type === 'ERROR' || m.type === 'ID-TAKEN') { clearTimeout(t); rej(new Error('relay ' + (m.payload?.msg || m.type))); return; }
        if (m.payload?.t && m.src) Promise.resolve(onMsg({ ...m.payload, from: m.src })).catch(fail);
      };
    };
    connect();
    beat = setInterval(() => { if (source?.readyState === WebSocket.OPEN) source.send('{"type":"HEARTBEAT"}'); }, 5000);
  });
}

/* ---- what this phone reveals ---- */
function kinds(code) {
  const k = decodeCode(code).cands.map(c => c.kind);
  return !k.length ? 'none' : k.every(x => x === 2) ? 'hidden' : 'visible';
}
function noteAddress(k) {
  record.thisPhone = k;
  const el = $('valid');
  if (camera) { el.textContent = 'Camera allowed for this try.'; el.className = 'dim'; }
  else if (k === 'hidden') { el.textContent = '✓ Address hidden, so this is a fair test.'; el.className = 'ok'; }
  else if (k === 'visible') { el.textContent = 'This phone is showing its address, perhaps because this site was allowed the camera before. Use a private tab for a fair test.'; el.className = 'warn'; }
  else { el.textContent = 'This phone found no local address. Check that it is on Wi-Fi.'; el.className = 'bad'; }
}

/* ---- results ---- */
function rows(list) {
  $('rows').replaceChildren(...list.flatMap(([a, b]) => {
    const t = document.createElement('dt'), d = document.createElement('dd');
    t.textContent = a; d.textContent = b; return [t, d];
  }));
  $('copy').onclick = async () => {
    const text = 'PocketForge link test\n' + list.map(r => r.join(': ')).join('\n') + '\n' + navigator.userAgent;
    try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; }
    catch { prompt('Copy this result', text); }
  };
  $('copy').textContent = 'Copy result';
  show('result');
}
const summary = outcome => [
  ['Result', outcome], ['Role', isHost ? 'Host' : 'Guest'], ['Try', String(attempt)],
  ['This phone', record.thisPhone || 'unknown'], ['Other phone', record.otherPhone || 'unknown'],
  ['Camera allowed here', camera ? 'yes' : 'no']
];
async function connected(seat) {
  const ms = Math.round(performance.now() - record.t0), mine = room;
  status('Connected directly', 'ok');
  show('qr', false); show('retry', false); show('cam', false);
  let left = 20, best = Infinity;
  const extra = () => [['Connect time', (ms / 1000).toFixed(1) + ' s'], ['Round trip', best < Infinity ? best.toFixed(0) + ' ms' : 'measuring']];
  mine.on('message', (from, m) => {
    if (m.ping) mine.send(from, { pong: m.ping });
    if (m.pong) { best = Math.min(best, performance.now() - m.pong); rows([...summary('Connected'), ...extra()]); if (--left > 0) setTimeout(ping, 100); }
  });
  const ping = () => mine.send(seat, { ping: performance.now() });
  mine.on('lost', () => { if (mine === room) status('The other phone left', 'warn'); });
  mine.on('closed', () => { if (mine === room) status('The other phone left', 'warn'); });
  rows([...summary('Connected'), ...extra()]);
  setTimeout(ping, 300);
}
function fail(e) {
  console.warn('[link-test]', e?.message || e);
  const relay = /relay|fetch|load failed|network/i.test(e?.message || '');
  $('small').textContent = 'Detail: ' + (e?.message || e);
  status(relay ? 'Couldn’t reach the relay. Check the internet connection.' : 'The phones couldn’t connect', 'bad');
  if (!relay) rows(summary('Failed'));
  if (!isHost) { show('retry'); show('cam', !camera && !relay); }
  else if (relay) show('retry');
  else { status('The phones couldn’t connect. Try again from the other phone.', 'bad'); show('cam', !camera); }
}

/* ---- host: one fresh invite for every knock ---- */
async function startHost() {
  show('home', false); show('live'); show('retry', false);
  topic ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), b => (b % 36).toString(36)).join('');
  const pending = new Map();
  await listen(async m => {
    if (m.t === 'knock') {
      record = { t0: performance.now() }; attempt++;
      status('Phone found. Connecting…');
      room?.leave();
      const mine = room = PfLink.host({ game: GAME, build: BUILD, name: 'Host', maxPlayers: 2 });
      mine.on('request', r => { $('small').textContent = r.emoji; r.admit(); });
      mine.on('joined', seat => connected(seat));
      const inv = await mine.invite();
      noteAddress(kinds(inv.text));
      pending.clear(); pending.set(m.from, inv);
      await post({ t: 'invite', to: m.from, code: inv.text });
    } else if (m.t === 'reply') {
      const inv = pending.get(m.from); if (!inv) return;
      pending.delete(m.from);
      record.otherPhone = kinds(m.code);
      await inv.accept(m.code);
    }
  });
  drawQr(location.origin + location.pathname + location.search + '#r=' + topic);
  show('qr'); status('Scan this with the other phone’s camera app');
}

/* ---- guest ---- */
let knockTimer;
async function startGuest() {
  show('home', false); show('live'); show('retry', false); show('cam', false); show('result', false);
  status('Finding the other phone…');
  record = { t0: performance.now() }; attempt++;
  const old = room, mine = room = PfLink.guest({ game: GAME, build: BUILD, name: 'Guest' });
  if (old?.seat != null) old.leave();
  mine.on('paired', e => { $('small').textContent = e; });
  mine.on('welcome', () => connected(0));
  let answered = false;
  clearTimeout(knockTimer);
  await listen(async m => {
    if (m.t !== 'invite' || answered) return;
    answered = true; clearTimeout(knockTimer);
    status('Connecting…');
    record.otherPhone = kinds(m.code);
    const reply = await mine.answer(m.code);
    noteAddress(kinds(reply.text));
    await post({ t: 'reply', to: m.from, code: reply.text });
    knockTimer = setTimeout(() => { if (mine === room && mine.seat === null) fail(new Error('no direct link')); }, 12000);
  });
  await post({ t: 'knock' });
  knockTimer = setTimeout(() => {
    if (answered) return;
    status('No answer. Keep the test page open on the other phone, then try again.', 'bad'); show('retry');
  }, 10000);
}

async function allowCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true });   // stays on: some browsers hide the address again once it stops
    camera = true; show('cam', false);
    addEventListener('pagehide', () => stream.getTracks().forEach(t => t.stop()));
    if (isHost) { $('valid').textContent = 'Camera allowed. Now try again from the other phone.'; $('valid').className = 'dim'; }
    else startGuest().catch(fail);
  } catch { $('valid').textContent = 'The camera wasn’t allowed.'; $('valid').className = 'warn'; }
}

function drawQr(text) {
  const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), q = 4, s = Math.floor(560 / (n + q * 2)), cv = $('qr');
  cv.width = cv.height = (n + q * 2) * s;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) c.fillRect((x + q) * s, (y + q) * s, s, s);
}

const start = () => (isHost ? startHost() : startGuest()).catch(fail);
$('host').onclick = () => { start(); PfLink.keepAwake(); };
$('retry').onclick = start;
$('cam').onclick = allowCamera;
if (!isHost) { start(); PfLink.keepAwake(); }
