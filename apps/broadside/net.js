// Broadside: two-phone play. Pairing by QR code with pf-link (same flow as Edge Pong),
// then plain JSON messages. Each phone keeps its own fleet secret and only answers shots.
import PfLink from './pf-link.js';
import qrcode from './vendor/qrcode.mjs';
import jsQR from './vendor/jsqr.mjs';

const GAME = 'broadside';
const BUILD = 'broadside-24'; // keep in step with VERSION in sw.js
const TRANSPORT = new URLSearchParams(location.search).has('local') ? 'local' : 'rtc';

const $ = id => document.getElementById(id);
const vis = (id, on) => { $(id).hidden = !on; };
const status = (el, text, err = false) => { $(el).textContent = text || ''; $(el).classList.toggle('err', !!err); };
const showPane = id => { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; $('screen').hidden = !!id; };

let room = null, invite = null, scanner = null, handler = null, onReady = null, stash = [];

export const isHost = () => !!room?.isHost;
export const paneOpen = () => $('screen').hidden;
function preserveNear(m) {
  if (m?.t !== 'res' || !Array.isArray(m.res?.results)) return m;
  return { ...m, res: { ...m.res, results: m.res.results.map(r => {
    const { near, ...result } = r;
    return near === true ? { ...result, near: true } : result;
  }) } };
}
export function send(m) { try { room?.broadcast(preserveNear(m)); } catch {} }
// Sees every incoming message first, before any screen does (used for the lobby status).
let tap = null;
export function setTap(fn) { tap = fn; }
export function setHandler(fn) { handler = fn; if (!fn) return; const q = stash; stash = []; for (const m of q) fn(m); }
export function leave() { stopScan(); invite?.cancel?.(); try { if (room && !room.closed) room.leave(); } catch {} room = null; handler = null; stash = []; showPane(null); }

export function open(cb, resumeText = '') {
  if (room) leave();
  onReady = cb;
  $('n-resume').hidden = !resumeText; $('n-resume-text').textContent = resumeText;
  showPane('s-net');
}
// Set when a camera app opened the game from an invite code.
export const invited = PfLink.openedInvite();
export const accept = () => startJoin(invited);
function done() { stopScan(); showPane(null); onReady?.(room); }

function bind() {
  room.on('message', (from, m) => {
    if (!m) return;
    m = preserveNear(m);
    tap?.(m);
    if (m.t === 'status') return; // lobby status only, never routed to a screen
    if (handler) handler(m); else stash.push(m);
  });
  // A dropped phone (lost signal, closed app, reload) shows as 'lost': the battle is saved and can be rejoined.
  // A player who quits on purpose sends 'bye' first.
  const lost = () => { toast('Connection lost'); handler?.({ t: 'lost' }); };
  room.on('lost', lost);
  room.on('closed', lost);
  room.on('host-changed', lost);
  room.on('rejoined', () => toast('Reconnected!'));
}
function toast(text) {
  let t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 3000);
}

/* ---------- QR in and out ---------- */
function drawQr(canvas, text) {
  const qr = qrcode(0, 'L');
  // Capitals and digits pack tighter, so the code at the end of a link gets its own segment.
  const [, head, tail] = text.match(/^(.*?)([0-9A-Z $%*+\-./:]*)$/);
  if (head) qr.addData(head, 'Byte');
  if (tail) qr.addData(tail, 'Alphanumeric');
  qr.make();
  const n = qr.getModuleCount(), quiet = 4, size = n + quiet * 2, s = Math.max(4, Math.floor(520 / size));
  canvas.width = canvas.height = size * s;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) c.fillRect((k + quiet) * s, (r + quiet) * s, s, s);
}
async function startScan(video) {
  stopScan();
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  video.srcObject = stream; await video.play().catch(() => {});
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  let alive = true, timer = 0;
  const result = new Promise(res => {
    const tick = () => {
      if (!alive) return;
      if (video.videoWidth) {
        const w = 480, h = Math.round(480 * video.videoHeight / video.videoWidth);
        cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h);
        const hit = jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
        if (hit && hit.data) { navigator.vibrate?.(30); return res(hit.data); }
      }
      timer = setTimeout(tick, 140);
    };
    tick();
  });
  scanner = { stop: () => { alive = false; clearTimeout(timer); stream.getTracks().forEach(t => t.stop()); video.srcObject = null; } };
  const code = await result; stopScan(); return code;
}
function stopScan() { scanner?.stop(); scanner = null; }
async function copy(text, statusId) {
  try { await navigator.clipboard.writeText(text); status(statusId, 'Code copied. Send it to the other phone.'); }
  catch { prompt('Copy this code', text); }
}

/* ---------- host ---------- */
async function startHost() {
  showPane('s-host');
  ['h-confirm', 'h-hotspot', 'h-scanner', 'h-paste'].forEach(id => vis(id, false));
  room = PfLink.host({ game: GAME, build: BUILD, name: 'Host', maxPlayers: 2, transport: TRANSPORT });
  room.on('request', onRequest);
  room.on('joined', () => done());
  room.on('version-mismatch', () => status('h-status', 'The other phone has a different version. Reload Broadside on both phones.', true));
  bind();
  if (TRANSPORT === 'rtc' && navigator.mediaDevices?.getUserMedia) {
    status('h-status', 'Allow the camera so you can scan their reply.');
    try { (await navigator.mediaDevices.getUserMedia({ video: true, audio: false })).getTracks().forEach(t => t.stop()); } catch {}
  }
  await makeInvite();
}
async function makeInvite() {
  vis('h-invite', true); vis('h-reply', true); vis('h-hotspot', false); vis('h-confirm', false);
  status('h-status', 'Getting ready…');
  invite?.cancel?.();
  invite = await room.invite();
  if (TRANSPORT === 'rtc' && invite.candidates === 0) { vis('h-invite', false); vis('h-reply', false); vis('h-hotspot', true); status('h-status', ''); return; }
  drawQr($('h-qr'), invite.qr);
  status('h-status', '');
}
async function hostReply(code) {
  status('h-status', 'Connecting…');
  try { await invite.accept(code); status('h-status', 'Connected. Checking the codes…'); }
  catch (e) { if (/same Wi-Fi/.test(e.message)) { vis('h-invite', false); vis('h-reply', false); vis('h-hotspot', true); } else status('h-status', e.message, true); }
}
function onRequest(req) {
  vis('h-invite', false); vis('h-reply', false); vis('h-scanner', false); vis('h-confirm', true);
  $('h-emoji').textContent = req.emoji; status('h-status', '');
  $('h-yes').onclick = () => { vis('h-confirm', false); status('h-status', 'Joining…'); req.admit(); };
  $('h-no').onclick = () => { req.reject(); status('h-status', 'Cancelled. Start again with a fresh code.'); makeInvite(); };
}

/* ---------- guest ---------- */
function startJoin(code) {
  showPane('s-join');
  vis('j-scan', true); vis('j-reply', false); vis('j-confirm', false); vis('j-paste', false);
  status('j-status', '');
  room = PfLink.guest({ game: GAME, build: BUILD, name: 'Guest', transport: TRANSPORT });
  room.on('paired', emoji => { vis('j-reply', false); vis('j-confirm', true); $('j-emoji').textContent = emoji; status('j-status', ''); });
  room.on('welcome', w => { PfLink.saveSession?.(GAME, { sessionId: w.sessionId, seat: w.seat }); done(); });
  room.on('rejected', reason => {
    vis('j-confirm', false); vis('j-scan', true); vis('j-reply', false);
    status('j-status', { version: 'This phone has a different version of Broadside. Reload it on both phones.', full: 'That game is already full.', declined: 'The host said the codes didn’t match. Try again.' }[reason] || 'Could not join.', true);
  });
  bind();
  if (code) guestCode(code); else scanInvite();
}
async function scanInvite() {
  try { guestCode(await startScan(document.querySelector('#j-scanner video'))); }
  catch { vis('j-paste', true); status('j-status', 'Camera not available. Paste the host’s code instead.', true); }
}
async function guestCode(code) {
  stopScan(); status('j-status', 'Preparing your reply…');
  try {
    const codes = await room.answer(code);
    vis('j-scan', false); vis('j-reply', true); drawQr($('j-qr'), codes.qr);
    $('j-copy').onclick = () => copy(codes.text, 'j-status'); status('j-status', '');
  } catch (e) { status('j-status', e.message || 'That code didn’t work.', true); if ($('j-paste').hidden) scanInvite(); }
}

/* ---------- wiring ---------- */
$('n-host').onclick = () => startHost();
$('n-join').onclick = () => startJoin();
$('n-back').onclick = () => leave();
$('h-copy').onclick = () => copy(invite.text, 'h-status');
$('h-paste-toggle').onclick = () => vis('h-paste', $('h-paste').hidden);
$('h-paste-go').onclick = () => hostReply($('h-paste-text').value);
$('h-retry').onclick = () => makeInvite();
$('h-scan').onclick = async () => {
  vis('h-reply', false); vis('h-invite', false); vis('h-scanner', true);
  try { const code = await startScan(document.querySelector('#h-scanner video')); vis('h-scanner', false); hostReply(code); }
  catch { vis('h-scanner', false); vis('h-reply', true); vis('h-invite', true); vis('h-paste', true); status('h-status', 'Camera not available. Paste their code instead.', true); }
};
$('h-scan-stop').onclick = () => { stopScan(); vis('h-scanner', false); vis('h-reply', true); vis('h-invite', true); };
$('h-back').onclick = () => leave();
$('j-paste-toggle').onclick = () => vis('j-paste', $('j-paste').hidden);
$('j-paste-go').onclick = () => guestCode($('j-paste-text').value);
$('j-back').onclick = () => leave();
