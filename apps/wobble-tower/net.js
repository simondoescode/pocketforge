// Own phones, for up to four. Phones pair by scanning each other's QR codes and then talk directly over the WiFi,
// through pf-link (the canonical copy is in sources/pf-link). app.js decides what the messages mean.
import PfLink from './pf-link.js';
import qrcode from './vendor/qrcode.mjs';
import jsQR from './vendor/jsqr.mjs';

const GAME = 'wobble-tower';
const BUILD = 'wobble-tower-8';                        // keep in step with VERSION in sw.js, so mixed versions don't pair
const LOCAL = new URLSearchParams(location.search).has('local');

const $ = id => document.getElementById(id);
let room = null, invite = null, camera = null, awake = null, events = null, visit = 0;

export const connected = () => !!room && !room.closed;
export const hosting = () => !!room?.isHost;
export const hostSeat = () => room?.hostSeat ?? 0;
export const seat = () => room?.seat ?? 0;
// The seats of every phone that is still in, this one too.
export const seats = () => room ? room.roster().filter(p => p.connected).map(p => p.seat) : [];
export const size = () => room ? room.roster().filter(p => p.connected).length : 0;
// One clock for every phone, in ms. If the host drops out the clock moves to a new phone, so keep it running on from where it was.
let adj = 0, last = [0, 0];
export const now = () => { if (!room) return performance.now(); const t = room.now() + adj; last = [t, performance.now()]; return t; };
const quiet = f => { try { f(); } catch { /* the 'lost' event follows */ } };
export const send = m => quiet(() => room?.broadcast(m));                       // to every other phone
export const toHost = m => quiet(() => room?.send(room.hostSeat, m));
export const to = (who, m) => quiet(() => room?.send(who, m));
// Where things are, many times a second. Lost ones don't matter. L is a list of numbers.
export const sendFast = L => quiet(() => room?.broadcastFast(new Float32Array(L)));
export const fastToHost = L => quiet(() => room?.sendFast(room.hostSeat, new Float32Array(L)));

// events: fast(from, numbers), joined(seat) on the host, ready() once this phone is in, message(from, m), lost(seat), host(mine, oldSeat), closed(), back()
export function open(on, note = '') {
  leave(); events = on;
  $('pairNote').textContent = note; $('pairNote').hidden = !note;
  pane('choose');
}
export function leave() {
  visit++; stopCamera(); invite?.cancel?.(); invite = null; adj = 0;
  const old = room; room = null; events = null;
  try { if (old && !old.closed) old.leave(); } catch { /* already gone */ }
  awake?.(); awake = null;
}
// Stop inviting, but keep the phones that are in.
export function done() { visit++; stopCamera(); invite?.cancel?.(); invite = null; }
export function more() { visit++; $('pairNote').hidden = true; offer(); }

// While a game is going on: show a code so that somebody can come (back) in. A phone whose room has closed opens a new
// one, and the clock runs on from where the game is.
export async function letIn(on, clock) {
  if (connected()) { more(); return; }
  const done = host(); events = on; adj = clock - room.now(); last = [clock, performance.now()]; return done;
}
export const setClock = who => to(who, { T: 'adj', adj });      // a phone that joins late needs it too

// Which game this phone was in, so it can ask for its seat back, even after the app was closed.
const seatBox = LOCAL ? sessionStorage : localStorage, SEAT = 'wobble-tower-seat', FRESH = 3 * 3600e3;
export function keepSeat(s) { try { if (s) seatBox.setItem(SEAT, JSON.stringify({ ...s, at: Date.now(), room: room && { sessionId: room.sessionId, seat: room.seat } })); else seatBox.removeItem(SEAT); } catch { /* storage is off */ } }
export function oldSeat() { try { const s = JSON.parse(seatBox.getItem(SEAT)); return s && Date.now() - s.at < FRESH ? s : null; } catch { return null; } }

export const invited = PfLink.openedInvite();       // set when a camera app opened the game from an invite code
export const accept = () => join(invited);
export const rejoin = () => join();

const PANES = ['choose', 'show', 'scan', 'match', 'wifi'];
function pane(name) {
  for (const p of PANES) $('pair-' + p).hidden = p !== name;
  // The steps at the top, from this phone's side: whose turn it is to scan.
  const at = name === 'match' ? 2 : name === 'show' ? (hosting() ? 0 : 1) : name === 'scan' ? (hosting() ? 1 : 0) : -1, L = $('pairSteps'); L.hidden = at < 0; $('pairTitle').textContent = name === 'choose' || name === 'wifi' || !room ? 'Play together' : hosting() ? 'Add a phone' : 'Join a game';
  [...L.children].forEach((e, i) => { e.className = i < at ? 'done' : i === at ? 'on' : ''; if (i < 2) e.textContent = hosting() === (i === 0) ? 'They scan' : 'You scan'; });
  $('typed').hidden = true; $('typeIt').hidden = false; $('typedCode').value = ''; say('');
  $('pair').scrollTop = 0;
}
function say(text, bad = false) { $('pairSay').textContent = text; $('pairSay').classList.toggle('bad', bad); }

function listen() {
  const mine = room, live = fn => (...a) => { if (room === mine) fn(...a); };
  room.on('message', live((from, m) => { if (!m || typeof m !== 'object') return; if (m.T === 'adj') adj = m.adj; else events?.message(from, m); }));
  room.on('fast', live((from, d) => { const b = d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : null; if (b && b.length % 4 === 0) events?.fast(from, new Float32Array(b.slice().buffer)); }));
  room.on('lost', live(who => events?.lost(who)));
  // Whoever is the host now can let more phones in, also one that took over.
  room.on('request', live(matched)); for (const k of ['joined', 'rejoined']) room.on(k, live(who => { stopCamera(); invite = null; if (!awake) stayAwake(); events?.joined(who); }));
  room.on('version-mismatch', live(() => say('The other phone has a different version of Wobble Tower. Reload it on both phones.', true)));
  room.on('closed', live(() => { const e = events; leave(); e?.closed(); }));
  room.on('host-changed', live((who, old) => {
    if (room.isHost) { adj = last[0] + performance.now() - last[1] - room.now(); send({ T: 'adj', adj }); }
    events?.host(room.isHost, old);
  }));
}
async function stayAwake() { const mine = room, release = await PfLink.keepAwake?.(); if (room === mine) awake = release; else release?.(); }
function ready() { stopCamera(); stayAwake(); events?.ready(); }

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
// Show the camera and wait for a code, from the camera or typed in. use(code) returns false to keep looking.
async function scan(title, use) {
  pane('scan'); $('scanHint').hidden = false; $('scanTitle').textContent = title;
  const mine = visit;
  $('typedGo').onclick = () => { const code = $('typedCode').value.trim(); if (code) { stopCamera(); use(code); } };
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); } catch {
    if (mine !== visit) return;
    $('lens').hidden = $('scanHint').hidden = true; $('typed').hidden = false; $('typeIt').hidden = true;
    return say('The camera isn’t available. Allow it in your browser, or paste their code here.', true);
  }
  const off = () => stream.getTracks().forEach(t => t.stop());
  if (mine !== visit || $('pair-scan').hidden) return off();
  stopCamera(); $('lens').hidden = false;
  const video = $('lens').querySelector('video'), canvas = document.createElement('canvas'), c = canvas.getContext('2d', { willReadFrequently: true });
  let timer = 0, alive = true;
  camera = () => { alive = false; clearTimeout(timer); off(); video.srcObject = null; };
  video.srcObject = stream; await video.play().catch(() => {});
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
}
let copyText = '';
// The first code is a link that opens the game, so it can also be sent in a message.
function show(hint, title, codes, next) {
  pane('show'); draw(codes.qr); copyText = /^https?:/i.test(codes.qr) ? codes.qr : codes.text;
  $('showHint').textContent = hint; $('showTitle').textContent = title;
  $('showNext').hidden = !next; $('showWait').hidden = $('showAgain').hidden = !!next; $('showNext').onclick = next;
}

// ---- the phone that starts the game ----------------------------------------------------------
// A seat stays with the phone that left, so there are more seats than players. app.js keeps count of the players.
const SEATS = 8;
export async function host() {
  const mine = ++visit;
  room = PfLink.host({ game: GAME, build: BUILD, name: 'Host', maxPlayers: SEATS, transport: LOCAL ? 'local' : 'rtc' });
  listen();
  // Browsers only share a phone's plain WiFi address once the camera is allowed, and it's needed next anyway.
  if (!LOCAL) try { say('Allow the camera, so you can scan their code next.'); (await navigator.mediaDevices.getUserMedia({ video: true, audio: false })).getTracks().forEach(t => t.stop()); } catch { /* codes can be pasted instead */ }
  if (mine === visit) offer();
}
async function offer(problem = '') {
  const mine = visit;
  invite?.cancel?.(); invite = null;
  let fresh;
  try { fresh = await room.invite(); } catch (e) { return mine === visit && say(e.message, true); }
  if (mine !== visit) return fresh.cancel?.();
  invite = fresh;
  if (!LOCAL && invite.candidates === 0) return pane('wifi');
  showInvite(); if (problem) say(problem, true);
}
const showInvite = () => show('Its own camera app will do, or tap “Join a game” there.', 'Scan this with the other phone', invite, () => scan('Now scan their phone', reply));
async function reply(code) {
  const mine = visit;
  pane('match'); $('emoji').textContent = ''; $('matchText').textContent = 'Connecting…'; $('matchHint').textContent = ''; $('matchButtons').hidden = true;
  try { await invite.accept(code); } catch (e) {
    if (mine !== visit) return;
    if (/same Wi-Fi/.test(e.message)) return pane('wifi');
    showInvite(); say(e.message || 'That code didn’t work. Try again.', true);
  }
}
const faces = text => { $('emoji').innerHTML = ''; for (const c of (Array.isArray(text) ? text : [...new Intl.Segmenter().segment(text)].map(s => s.segment)).filter(c => c.trim())) $('emoji').append(Object.assign(document.createElement('span'), { textContent: c })); };
function matched(req) {
  pane('match'); faces(req.emoji); $('matchText').textContent = 'Same pictures on both phones?'; $('matchHint').textContent = 'This makes sure you’re joined to each other and nobody else.'; $('matchButtons').hidden = false;
  $('matchYes').onclick = () => { $('matchButtons').hidden = true; $('matchText').textContent = 'Starting…'; $('matchHint').textContent = ''; req.admit(); };
  $('matchNo').onclick = () => { req.reject(); offer('Stopped. Here’s a new code.'); };
}

// ---- the phone that joins --------------------------------------------------------------------
function join(code) {
  visit++;
  room = PfLink.guest({ game: GAME, build: BUILD, name: 'Guest', maxPlayers: SEATS, rejoin: oldSeat()?.room || null, transport: LOCAL ? 'local' : 'rtc' });
  room.on('paired', emoji => { pane('match'); faces(emoji); $('matchText').textContent = 'Same pictures on both phones?'; $('matchHint').textContent = 'If so, tap Yes on the other phone.'; $('matchButtons').hidden = true; });
  room.on('welcome', ready);
  room.on('rejected', why => {
    const text = { version: 'The other phone has a different version of Wobble Tower. Reload it on both phones.', full: 'That game is already full.', declined: 'The other phone said the pictures didn’t match. Try again.' }[why] || 'Couldn’t join that game.';
    const e = events; leave(); events = e; pane('choose'); say(text, true);
  });
  listen();
  if (code) { pane('match'); $('emoji').textContent = ''; $('matchText').textContent = 'Joining the game…'; $('matchHint').textContent = ''; $('matchButtons').hidden = true; answer(code); } else look();
}
const look = problem => { scan('Scan the code on the other phone', answer); if (problem) say(problem, true); };
async function answer(code) {
  const mine = visit;
  say('Getting your code ready…');
  let codes;
  try { codes = await room.answer(code); } catch (e) { return mine === visit && look(e.message || 'That code didn’t work.'); }
  if (mine === visit) show('On the other phone, tap “They’ve scanned it”, then point it here.', 'Now let them scan this', codes, null);
}

$('joinGame').onclick = () => join();
$('showAgain').onclick = () => { const e = events; leave(); events = e; join(); };
$('wifiRetry').onclick = () => offer();
// One step back from the camera. Says whether there was one to take.
export function back() {
  if ($('pair-scan').hidden) return false; stopCamera();
  if (hosting() && invite) showInvite(); else { const e = events; leave(); events = e; pane('choose'); } return true;
}
$('typeIt').onclick = () => { $('typed').hidden = !$('typed').hidden; if (!$('typed').hidden) $('typedCode').focus(); };
$('copyCode').onclick = async () => {
  const link = /^https?:/i.test(copyText);
  if (navigator.share) try { return await navigator.share(link ? { title: 'Wobble Tower', text: 'Join my tower. We need to be on the same WiFi.', url: copyText } : { text: copyText }); } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(copyText); say('Copied. Send it to the other phone and paste it there.'); } catch { prompt('Copy this code', copyText); }
};
