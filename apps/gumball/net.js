// Races against a friend. Phones pair by scanning a QR code (two, without internet) and then talk directly over the Wi-Fi,
// through pf-link (the canonical copy is in sources/pf-link). app.js decides what the messages mean.
import PfLink from './pf-link.js';
import Carry from './pf-carry.js';
import qrcode from './vendor/qrcode.mjs';
import jsQR from './vendor/jsqr.mjs';

const GAME = 'gumball';
const BUILD = 'gumball-32';                        // keep in step with VERSION in sw.js, so mixed versions don't pair
const LOCAL = new URLSearchParams(location.search).has('local');

const $ = id => document.getElementById(id);
let room = null, invite = null, camera = null, awake = null, events = null, visit = 0;
let carry = null, unsend = null, replyTimer = 0, scanned = false, facing = 'user';

export const connected = () => !!room && !room.closed;
export const hosting = () => !!room?.isHost;
export const now = () => room ? room.now() : Date.now();      // one clock for both phones, in ms
export const send = m => { try { room?.broadcast(m); } catch { /* the 'lost' event follows */ } };

// events: ready() once paired, message(m), lost() if the other phone drops out.
export function open(on, note = '') {
  leave(); events = on;
  $('pairNote').textContent = note; $('pairNote').hidden = !note;
  pane('choose');
}
export function leave() {
  visit++; stopCamera(); stopCarry(); invite?.cancel?.(); invite = null;
  const old = room; room = null; events = null;
  try { if (old && !old.closed) old.leave(); } catch { /* already gone */ }
  awake?.(); awake = null;
}

export const invited = PfLink.openedInvite();       // set when a camera app opened the game from an invite code
export const accept = () => join(invited);

const PANES = ['choose', 'show', 'scan', 'match', 'wifi'];
function pane(name) {
  for (const p of PANES) $('pair-' + p).hidden = p !== name;
  $('typed').hidden = true; $('typedCode').value = ''; say('');
  $('pair').scrollTop = 0;
}
function say(text, bad = false) { $('pairSay').textContent = text; $('pairSay').classList.toggle('bad', bad); }

function listen() {
  // A phone that is busy (making a car, or getting its graphics back) can go quiet for a while. Wait 15 seconds for it, not 6. A closed connection still
  // ends the race at once.
  const seen = room._lastSeen, when = seen.get.bind(seen); seen.get = seat => { const t = when(seat); return t === undefined ? t : t + 9000; };
  const mine = room, live = fn => (...a) => { if (room === mine) fn(...a); };
  room.on('message', live((from, m) => { if (m && typeof m === 'object') events?.message(m); }));
  room.on('fast', live((from, b) => onfast?.(b)));
  const lost = live(() => { const e = events; leave(); e?.lost(); });
  room.on('lost', lost); room.on('closed', lost); room.on('host-changed', lost);
}
async function ready() {
  stopCamera(); stopCarry(); events?.ready();
  const mine = visit, release = await PfLink.keepAwake?.();
  if (mine === visit) awake = release; else release?.();
}

// ---- codes ----------------------------------------------------------------------------------
function draw(text) {
  const qr = qrcode(0, 'L');
  // Capitals and digits pack tighter, so the code at the end of a link gets its own segment.
  const [, head, tail] = text.match(/^(.*?)([0-9A-Z $%*+\-./:]*)$/);
  if (head) qr.addData(head, 'Byte');
  if (tail) qr.addData(tail, 'Alphanumeric');
  qr.make();
  const n = qr.getModuleCount(), quiet = 4, size = n + quiet * 2, s = Math.max(4, Math.floor(640 / size)), canvas = $('qr');
  canvas.width = canvas.height = size * s;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) c.fillRect((k + quiet) * s, (r + quiet) * s, s, s);
}
function stopCamera() { camera?.(); camera = null; }
// Show the camera and wait for a code, from the camera or typed in.
async function scan(title, use) {
  pane('scan'); $('scanTitle').textContent = title;
  const mine = visit;
  $('typedGo').onclick = () => { const code = $('typedCode').value.trim(); if (code) { stopCamera(); use(code); } };
  $('lens').hidden = false;
  if (await watch($('lens').querySelector('video'), 'environment', () => mine === visit && !$('pair-scan').hidden, use) || mine !== visit) return;
  $('lens').hidden = true; $('typed').hidden = false;
  say('The camera isn’t available. Allow it in your browser, or paste their code here.', true);
}
// Look for a code with one of the cameras. Says whether there was a camera to look with.
async function watch(video, camera2, wanted, use) {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: camera2 }, audio: false }); } catch { return false; }
  const off = () => stream.getTracks().forEach(t => t.stop());
  if (!wanted()) { off(); return true; }
  stopCamera();
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d', { willReadFrequently: true });
  let timer = 0, alive = true;
  camera = () => { alive = false; clearTimeout(timer); off(); video.srcObject = null; };
  video.srcObject = stream; video.style.transform = camera2 === 'user' ? 'scaleX(-1)' : ''; await video.play().catch(() => {});
  const look = () => {
    if (!alive) return;
    if (video.videoWidth) {
      const w = canvas.width = 480, h = canvas.height = Math.round(480 * video.videoHeight / video.videoWidth);
      c.drawImage(video, 0, 0, w, h);
      const hit = jsQR(c.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (hit?.data) { navigator.vibrate?.(30); stopCamera(); return use(hit.data); }
    }
    timer = setTimeout(look, 140);
  };
  look();
  return true;
}
function stopCarry() { carry?.stop(); carry = null; unsend?.(); unsend = null; clearTimeout(replyTimer); }
function wait(text) { pane('match'); $('emoji').textContent = ''; $('matchText').textContent = text; $('matchButtons').hidden = true; }
let copyText = '';
function show(step, title, codes, next) {
  pane('show'); draw(codes.qr); copyText = codes.text;
  $('showStep').textContent = step; $('showTitle').textContent = title;
  $('showNext').hidden = !next; $('showWait').hidden = $('showAgain').hidden = !!next; $('showNext').onclick = next; $('peek').hidden = $('flipCam').hidden = $('scanTheirs').hidden = true;
}

// ---- the phone that starts the game ----------------------------------------------------------
async function host() {
  ++visit;
  room = PfLink.host({ game: GAME, build: BUILD, name: 'Host', maxPlayers: 2, transport: LOCAL ? 'local' : 'rtc' });
  room.on('request', matched); room.on('joined', () => ready());
  room.on('version-mismatch', () => say('The other phone has a different version of Full Metal Gumball. Reload it on both phones.', true));
  listen();
  offer();
}
// With internet, the other phone's reply arrives by itself (pf-carry) and this phone asks whether to let it in.
// Without, the front camera beside the code reads their reply when they hold it up, so there's nothing to tap.
// Browsers only share a phone's plain Wi-Fi address once the camera is allowed, so that also helps a second try.
async function offer(problem = '', { camera: ask = false, offline = false } = {}) {
  const mine = visit;
  stopCamera(); stopCarry(); invite?.cancel?.(); invite = null; scanned = false;
  wait('Getting your code ready…');
  if (ask && !LOCAL) { say('Allow the camera, so it can read their code.'); try { (await navigator.mediaDevices.getUserMedia({ video: true, audio: false })).getTracks().forEach(t => t.stop()); } catch { /* codes can be pasted instead */ } }
  if (mine !== visit) return;
  let fresh;
  try { fresh = await room.invite(); } catch (e) { return mine === visit && say(e.message, true); }
  if (mine !== visit) return fresh.cancel?.();
  invite = fresh;
  if (!LOCAL && invite.candidates === 0) return pane('wifi');
  if (!LOCAL && !offline) {
    carry = Carry.wait(invite.text, code => { if (mine === visit && invite === fresh) reply(code); });
    const online = await carry.ready;
    if (mine !== visit || invite !== fresh) return;
    if (!online) return offer(problem, { camera: true, offline: true });
  }
  showInvite(offline); if (problem) say(problem, true);
}
let byHand = false;
function showInvite(hand = byHand) {
  byHand = hand;
  show(hand ? 'Then hold their screen up to this one, so the camera can see their code.' : '', 'Scan this with the other phone’s camera', invite, () => scan('Now scan the code on their phone', byCamera));
  // Only needed if the reply can't get here by itself, so it's a small link and not the next step.
  $('showNext').textContent = LOCAL ? 'They’ve scanned it' : 'Scan their code'; $('showNext').hidden = !LOCAL; $('scanTheirs').hidden = LOCAL || hand;
  $('showWait').hidden = hand || LOCAL;
  if (hand) peek();
}
async function peek() {
  const mine = visit, inv = invite;
  $('peek').hidden = $('flipCam').hidden = false;
  if (await watch($('peek').querySelector('video'), facing, () => mine === visit && invite === inv && !$('pair-show').hidden, byCamera) || mine !== visit || invite !== inv) return;
  $('peek').hidden = $('flipCam').hidden = true; $('showNext').hidden = false;     // no camera: the next screen takes a pasted code
}
const byCamera = code => { scanned = true; return reply(code); };
async function reply(code) {
  const mine = visit;
  stopCamera(); wait('Connecting…');
  try { await invite.accept(code); } catch (e) {
    if (mine !== visit) return;
    if (/same Wi-Fi/.test(e.message)) return pane('wifi');
    scanned = false; showInvite(); say(e.message || 'That code didn’t work. Try again.', true);
  }
}
function matched(req) {
  // A scanned or pasted reply is already a yes, and so is a phone coming back to its own seat.
  const known = scanned || req.rejoin; carry?.stop(); wait(known ? 'Starting…' : 'A phone wants to join');
  $('emoji').textContent = req.emoji;
  if (known) return req.admit();
  $('matchButtons').hidden = false;
  $('matchYes').onclick = () => { $('matchButtons').hidden = true; $('matchText').textContent = 'Starting…'; req.admit(); };
  $('matchNo').onclick = () => { req.reject(); offer(); };
}

// ---- the phone that joins --------------------------------------------------------------------
function join(code) {
  visit++;
  room = PfLink.guest({ game: GAME, build: BUILD, name: 'Guest', transport: LOCAL ? 'local' : 'rtc' });
  room.on('paired', emoji => { stopCarry(); wait('Waiting for the other phone to let you in'); $('emoji').textContent = emoji; });
  room.on('welcome', () => ready());
  room.on('rejected', why => {
    const text = { version: 'The other phone has a different version of Full Metal Gumball. Reload it on both phones.', full: 'That game already has two players.', declined: 'The other phone didn’t let you in.' }[why] || 'Couldn’t join that game.';
    const e = events; leave(); events = e; pane('choose'); say(text, true);
  });
  listen();
  if (code) { wait('Joining the game…'); answer(code); } else look();
}
const look = problem => { scan('Scan the code on the other phone', answer); if (problem) say(problem, true); };
async function answer(code) {
  const mine = visit;
  wait('Joining the game…');
  let codes;
  try { codes = await room.answer(code); } catch (e) { return mine === visit && look(e.message || 'That code didn’t work.'); }
  if (mine !== visit) return;
  // Send the reply over the internet. If that doesn't connect the phones quickly, show it for the host to scan.
  const joining = room;
  const byHand = () => { clearTimeout(replyTimer); if (mine === visit && room === joining && joining.seat === null && !joining.emoji) show('', 'Hold this up to the other phone’s screen, so its camera can see it', codes, null); };
  if (LOCAL) return byHand();
  replyTimer = setTimeout(byHand, 6000);
  unsend = Carry.send(code, codes.text, byHand);
}

$('hostGame').onclick = host;
$('joinGame').onclick = () => join();
$('showAgain').onclick = () => { const e = events; leave(); events = e; join(); };
$('wifiRetry').onclick = () => offer('', { camera: true });
$('scanTheirs').onclick = () => $('showNext').click();
$('flipCam').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; peek(); };
$('scanBack').onclick = () => { stopCamera(); if (hosting()) return showInvite(); const e = events; leave(); events = e; pane('choose'); };
$('typeIt').onclick = () => { $('typed').hidden = !$('typed').hidden; if (!$('typed').hidden) $('typedCode').focus(); };
$('copyCode').onclick = async () => {
  try { await navigator.clipboard.writeText(copyText); say('Copied. Send it to the other phone and paste it there.'); } catch { prompt('Copy this code', copyText); }
};
// Small, frequent messages that may get lost on the way.
let onfast = null; export const onFast = fn => { onfast = fn; };
export const fast = buf => { try { room?.broadcastFast(buf); } catch { /* the 'lost' event follows */ } };
