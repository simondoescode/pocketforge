// Edge Pong — two phones top to top, one ball crossing between them.
// Uses pf-link for pairing (QR codes, no server) and the connection.
import PfLink from './pf-link.js';
import Carry from './pf-carry.js';
import qrcode from './vendor/qrcode.mjs';
import jsQR from './vendor/jsqr.mjs';

const BUILD = 'edge-pong-10';         // keep in step with VERSION in sw.js
const GAME = 'edge-pong';
const WIN = 7;
const TRANSPORT = new URLSearchParams(location.search).has('local') ? 'local' : 'rtc'; // ?local = two tabs on one computer

const $ = id => document.getElementById(id);
const show = id => { for (const s of document.querySelectorAll('.screen, #game')) s.hidden = s.id !== id; };
const status = (el, text, err = false) => { $(el).textContent = text || ''; $(el).classList.toggle('err', !!err); };
const vis = (id, on) => { $(id).hidden = !on; };

let lastReply = null;
let speed = 'normal';
try { const saved = localStorage.getItem('edge-pong-speed'); if (['chill', 'normal', 'fast'].includes(saved)) speed = saved; } catch {}
let carry = null, stopSend = null, scanned = false, facing = 'user', emoji = '';
let room = null, invite = null, game = null, scanner = null, releaseWake = null;

/* ---------------------------------------------------------------- QR in and out */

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

async function startScan(video, camera = 'environment') {
  stopScan();
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: camera }, audio: false });
  video.srcObject = stream;
  video.style.transform = camera === 'user' ? 'scaleX(-1)' : '';
  await video.play().catch(() => {});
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
  const code = await result;
  stopScan();
  return code;
}
function stopScan() { scanner?.stop(); scanner = null; }

async function copy(text, statusId) {
  try { await navigator.clipboard.writeText(text); status(statusId, 'Code copied. Send it to the other phone.'); }
  catch { prompt('Copy this code', text); }
}

/* ---------------------------------------------------------------- Host */

async function startHost(existing) {
  show('s-host');
  if (!existing) {
    room = PfLink.host({ game: GAME, build: BUILD, name: 'Host', maxPlayers: 2, transport: TRANSPORT });
    room.on('request', onRequest);
    room.on('joined', () => goLobby());
    room.on('rejoined', () => { stopPairing(); if (game) resumeAfterRejoin(); else goLobby(); });
    room.on('lost', () => game?.lost());
    room.on('version-mismatch', () => status('h-status', 'The other phone has a different version. Reload Edge Pong on both phones.', true));
    bindRoom();
  }
  await makeInvite();
}

function stopPairing() { stopScan(); carry?.stop(); carry = null; stopSend?.(); stopSend = null; }

// With internet, the other phone's reply arrives by itself (pf-carry) and the host taps Let them in.
// Without it, this phone's front camera watches for their reply code, so there's nothing to tap.
//
// Phones only put their real local address in the pairing code once the page has camera permission
// (otherwise they use a masked .local name some routers block), so `withCamera` also helps a second try.
async function makeInvite(withCamera = false, offline = false) {
  const mine = room;
  stopPairing(); invite?.cancel?.(); invite = null; scanned = false;
  for (const id of ['h-invite', 'h-reply', 'h-hotspot', 'h-confirm', 'h-scanner', 'h-paste']) vis(id, false);
  status('h-status', 'Getting ready…');
  if (withCamera) await warmCamera();
  const inv = await mine.invite();
  if (room !== mine) return inv.cancel();
  invite = inv;
  if (TRANSPORT === 'rtc' && inv.candidates === 0) return hotspot();
  if (TRANSPORT === 'rtc' && !offline) carry = Carry.wait(inv.text, code => { if (invite === inv) hostReply(code); });
  const online = await carry?.ready;
  if (room !== mine || invite !== inv) return;
  if (TRANSPORT === 'rtc' && !online && !offline) return makeInvite(true, true);
  vis('h-invite', true); vis('h-reply', true); vis('h-scan', true);
  $('h-reply-text').textContent = online ? 'If a code appears on their phone, scan it here.' : 'Then hold their screen up to this one, so the camera can see their code.';
  drawQr($('h-qr'), inv.qr);
  status('h-status', '');
  if (TRANSPORT === 'rtc' && !online) scanReply();
}
async function warmCamera() {
  if (TRANSPORT !== 'rtc' || !navigator.mediaDevices?.getUserMedia) return;
  status('h-status', 'Allow the camera so it can read their reply.');
  try { (await navigator.mediaDevices.getUserMedia({ video: true, audio: false })).getTracks().forEach(t => t.stop()); }
  catch {}
}

function hotspot() {
  stopPairing();
  vis('h-invite', false); vis('h-reply', false); vis('h-confirm', false); vis('h-hotspot', true);
  status('h-status', '');
}

async function hostReply(code) {
  const inv = invite;
  status('h-status', 'Connecting…');
  try { await inv.accept(code); stopScan(); }
  catch (e) {
    if (invite !== inv) return;
    if (/same Wi-Fi/.test(e.message)) hotspot();
    else { status('h-status', e.message, true); if (scanned && !scanner) setTimeout(() => { if (invite === inv && !$('h-reply').hidden) scanReply(); }, 1200); }
  }
}

function onRequest(req) {
  emoji = req.emoji;
  carry?.stop(); stopScan();
  // Scanning or pasting their reply is already a yes, and so is a phone coming back to its own seat.
  if (scanned || req.rejoin) { status('h-status', 'Joining…'); return req.admit(); }
  vis('h-invite', false); vis('h-reply', false); vis('h-confirm', true);
  $('h-emoji').textContent = req.emoji;
  status('h-status', '');
  $('h-yes').onclick = () => { vis('h-confirm', false); status('h-status', 'Joining…'); req.admit(); };
  $('h-no').onclick = () => { req.reject(); makeInvite(); };
}

$('h-copy').onclick = () => copy(invite.text, 'h-status');
$('h-paste-toggle').onclick = () => vis('h-paste', $('h-paste').hidden);
$('h-paste-go').onclick = () => { scanned = true; hostReply($('h-paste-text').value); };
$('h-retry').onclick = () => makeInvite(true);
async function scanReply() {
  const inv = invite;
  vis('h-scan', false); vis('h-scanner', true);
  try {
    const code = await startScan(document.querySelector('#h-scanner video'), facing);
    if (invite !== inv) return;
    vis('h-scanner', false); vis('h-scan', true);
    scanned = true; hostReply(code);
  } catch { vis('h-scanner', false); vis('h-scan', true); vis('h-paste', true); status('h-status', 'Camera not available. Paste their code instead.', true); }
}
$('h-scan').onclick = () => scanReply();
$('h-flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; scanReply(); };
$('h-back').onclick = () => home();

/* ---------------------------------------------------------------- Guest */

let replyTimer = 0;
async function startJoin(rejoin, code) {
  show('s-join');
  clearTimeout(replyTimer); vis('j-scan', true); vis('j-reply', false); vis('j-confirm', false); vis('j-paste', false);
  status('j-status', '');
  room = PfLink.guest({ game: GAME, build: BUILD, name: 'Guest', transport: TRANSPORT, rejoin: rejoin || null });
  room.on('paired', e => { emoji = e; clearTimeout(replyTimer); stopSend?.(); vis('j-reply', false); vis('j-confirm', true); $('j-emoji').textContent = e; status('j-status', ''); });
  room.on('welcome', w => {
    PfLink.saveSession(GAME, { sessionId: w.sessionId, seat: w.seat });
    if (game) resumeAfterRejoin(); else goLobby();
  });
  room.on('rejected', reason => {
    vis('j-confirm', false); vis('j-scan', true); vis('j-reply', false);
    const msg = { version: 'This phone has a different version of Edge Pong. Reload it on both phones.',
                  full: 'That game is already full.', declined: 'The host didn’t let you in.' }[reason] || 'Could not join.';
    status('j-status', msg, true);
    if (reason === 'version') updateAndReload();
  });
  room.on('closed', () => game?.hostGone());
  room.on('host-changed', () => { if (game && !room.isHost) game.hostGone(); });
  bindRoom();
  if (code) guestCode(code); else scanInvite();
}

async function scanInvite() {
  try { guestCode(await startScan(document.querySelector('#j-scanner video'))); }
  catch { vis('j-paste', true); status('j-status', 'Camera not available. Paste the host’s code instead.', true); }
}

async function guestCode(code) {
  stopScan();
  status('j-status', 'Preparing your reply…');
  try {
    const codes = await room.answer(code);
    lastReply = codes;
    vis('j-scan', false);
    drawQr($('j-qr'), codes.qr);
    $('j-copy').onclick = () => copy(codes.text, 'j-status');
    // Send the reply over the internet. If that doesn't connect us quickly, show it for the host to scan.
    const mine = room, showReply = () => { clearTimeout(replyTimer); if (room === mine && $('j-confirm').hidden && mine.seat === null) { vis('j-reply', true); status('j-status', ''); } };
    if (TRANSPORT !== 'rtc') return showReply();
    status('j-status', 'Connecting…');
    clearTimeout(replyTimer); replyTimer = setTimeout(showReply, 6000);
    stopSend = Carry.send(code, codes.text, showReply);
  } catch (e) {
    status('j-status', e.message || 'That code didn’t work.', true);
    if ($('j-paste').hidden) scanInvite();
  }
}

$('j-paste-toggle').onclick = () => vis('j-paste', $('j-paste').hidden);
$('j-paste-go').onclick = () => guestCode($('j-paste-text').value);
$('j-back').onclick = () => home();

function updateAndReload() {
  const b = document.createElement('button');
  b.textContent = 'Update and reload'; b.style.width = '100%';
  b.onclick = async () => { try { await window.pfReg?.update(); } catch {} location.reload(); };
  $('j-status').after(b);
}

/* ---------------------------------------------------------------- Lobby + shared */

function bindRoom() {
  room.on('message', (from, m) => {
    if (!m) return;
    if (m.speed) setSpeed(m.speed);
    if (m.type === 'start') startGame();
    else game?.onMessage(m);
  });
  room.on('fast', (from, data) => game?.onFast(data));
}

function goLobby() {
  stopPairing(); clearTimeout(replyTimer);
  $('l-emoji').textContent = emoji;
  show('s-lobby');
  vis('l-start', room.isHost); vis('l-speed', room.isHost); vis('l-powers', room.isHost); vis('l-wait', !room.isHost);
  if (room.isHost) chooseSpeed(speed); else setSpeed(speed);
  $('l-info').innerHTML = room.isHost ? 'You’re the <b style="color:var(--you)">orange</b> paddle. Tap Start when you’re both ready.'
                                      : 'You’re the <b style="color:var(--you)">orange</b> paddle on this phone.';
}
$('l-start').onclick = () => { room.broadcast({ type: 'start', speed }); startGame(); };
$('l-leave').onclick = () => home();

// The host picks the speed; the other phone just shows it.
function setSpeed(name) {
  if (!SPEEDS[name]) return;
  speed = name;
  for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', b.dataset.speed === name);
  $('l-wait').textContent = `${SPEEDS[name].label} speed. Waiting for the host to start…`;
}
function chooseSpeed(name) {
  setSpeed(name);
  try { localStorage.setItem('edge-pong-speed', name); } catch {}
  room?.broadcast({ type: 'speed', speed: name });
}
for (const b of document.querySelectorAll('[data-speed]')) b.onclick = () => chooseSpeed(b.dataset.speed);

// Practice: one phone against the computer. A stand-in room means the game itself runs exactly as a host.
let level = 'medium';
try { const saved = localStorage.getItem('edge-pong-level'); if (['easy', 'medium', 'hard'].includes(saved)) level = saved; } catch {}
function setLevel(name) {
  level = name;
  try { localStorage.setItem('edge-pong-level', name); } catch {}
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', b.dataset.level === name);
}
for (const b of document.querySelectorAll('[data-level]')) b.onclick = () => setLevel(b.dataset.level);
$('b-solo').onclick = () => { show('s-solo'); setSpeed(speed); setLevel(level); };
$('p-back').onclick = () => home();
$('p-start').onclick = () => {
  room = { solo: true, isHost: true, closed: false, now: () => performance.now(), broadcast() {}, sendFast() {}, leave() {} };
  startGame();
};
$('b-pause').onclick = () => game?.pause();
addEventListener('visibilitychange', () => { if (document.hidden) game?.pause(); });

// Power-ups on or off: also the host's choice, and only the host's phone needs to know.
let powers = true;
try { powers = localStorage.getItem('edge-pong-powers') !== 'off'; } catch {}
function setPowers(on) {
  powers = on;
  try { localStorage.setItem('edge-pong-powers', on ? 'on' : 'off'); } catch {}
  for (const b of document.querySelectorAll('.powers')) { b.setAttribute('aria-checked', on); b.lastElementChild.textContent = on ? 'On' : 'Off'; }
}
setPowers(powers);
for (const b of document.querySelectorAll('.powers')) b.onclick = () => setPowers(!powers);

function home() {
  stopPairing(); invite?.cancel?.();
  if (room && !room.closed) room.leave();
  history.replaceState(history.state, '', location.pathname + location.search);
  location.reload();
}

// The phone's back button. The snippet in index.html calls this.
let leaving = false;                 // asking whether to leave a two-phone game, which carries on behind the question
window.pfBack = {
  deep: () => $('s-home').hidden,
  go() {
    if ($('game').hidden) return home();
    if (!$('ov').hidden) return leaving ? closeOverlay() : game.solo && game.phase === 'paused' ? game.resume() : home();
    if (game.solo) return game.pause();
    overlay('Leave this game?', 'The other phone will be left on its own.', [['Leave', () => home(), true], ['Keep playing', () => closeOverlay()]]);
    leaving = true;
  },
};

$('b-host').onclick = () => startHost();
$('b-join').onclick = () => startJoin();

function overlay(title, text, actions = [], qrText = null) {
  leaving = false;
  vis('ov', true); vis('ov-speed', false); vis('ov-powers', false); vis('ov-level', false);
  $('ov-title').textContent = title; $('ov-text').textContent = text;
  vis('ov-qr', !!qrText); if (qrText) drawQr($('ov-qrc'), qrText);
  const box = $('ov-actions'); box.innerHTML = '';
  for (const [label, fn, alt] of actions) { const b = document.createElement('button'); b.textContent = label; if (alt) b.className = 'alt'; b.onclick = fn; box.appendChild(b); }
}
const closeOverlay = () => vis('ov', false);

function resumeAfterRejoin() {
  show('game'); closeOverlay();
  if (room.isHost) game.serve(game.lastLoser || 'host');
}

/* ---------------------------------------------------------------- Sound */

let actx = null;
function beep(freq, ms = 60, type = 'square', vol = 0.06) {
  if (!actx) return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq; g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000);
  o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + ms / 1000);
}
addEventListener('pointerdown', () => { if (!actx) { try { actx = new AudioContext(); } catch {} } actx?.resume?.(); }, { capture: true });
const SFX = { power: () => [660, 880, 1175].forEach((f, i) => setTimeout(() => beep(f, 90, 'triangle', .1), i * 60)), shield: () => { beep(300, 160, 'triangle', .12); beep(900, 90, 'sine', .06); }, smash: () => { beep(180, 160, 'sawtooth', .08); beep(990, 60); }, hit: () => beep(660), wall: () => beep(440, 40), score: () => { beep(330, 120, 'triangle', .1); setTimeout(() => beep(220, 180, 'triangle', .1), 120); }, win: () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 160, 'triangle', .1), i * 140)) };

/* ---------------------------------------------------------------- Game */
// World: x 0..1 across, y 0..2 along both phones. The host's phone shows y 0..1
// (their paddle near y 0), the guest's phone shows y 1..2 turned round. y = 1 is the seam.

// The paddles sit a fifth of the way up so there's room for a thumb underneath.

const PW = 0.26, R = 0.024, RY = 0.018, PY_HOST = 0.2, PY_GUEST = 1.8, SEND_MS = 33;
const ASPECT = 0.46;                  // a phone's width / height, so angles look right on screen
const MAX_ANGLE = 55 * Math.PI / 180; // how sharply the very edge of a paddle sends the ball
// Speeds are in screen heights per second; gain is applied on every paddle hit.
const SPEEDS = {
  chill: { label: 'Chill', start: 0.51, gain: 1.03, max: 1.5 },
  normal: { label: 'Normal', start: 0.73, gain: 1.06, max: 2.24 },
  fast: { label: 'Fast', start: 1.0, gain: 1.07, max: 2.6 },
};
// Practice puts the computer's paddle near the top of the same screen. That court is shorter, so the ball is slowed to match.
const FAR = { paddle: PY_GUEST, shield: 1.835, goal: 2.03, serve: 1 };
const FAR_SOLO = { paddle: 0.86, shield: 0.895, goal: 1.03, serve: 0.53 };
const SOLO_PACE = 0.75;
// The computer: how fast it moves (screen widths per second) and how badly it misjudges where the ball will land.
const LEVELS = { easy: { move: 0.6, miss: 0.15 }, medium: { move: 0.9, miss: 0.11 }, hard: { move: 1.4, miss: 0.095 } };
const INK = '243,236,230', YOU = '255,122,47', THEM = '63,208,201';
const TRAIL_MS = 260;
// Power-ups float on the table. Whoever hit the ball last collects the ones it passes through.
const SHIELD_Y = 0.165;               // just below the paddle, along the top of the thumb strip
const ITEM_R = 0.042, ITEM_MS = 12000, EFFECT_MS = 10000, SMASH = 1.35;
const GOLD = '255,210,92';
const POWERS = {
  wide: { you: 'Wide paddle', them: 'They got a wide paddle' },
  shrink: { you: 'Their paddle shrank', them: 'Your paddle shrank' },
  shield: { you: 'Shield up', them: 'They got a shield' },
  smash: { you: 'Smash ready', them: 'They have a smash ready' },
  slow: { you: 'Ball slowed', them: 'Ball slowed' },
};
const other = who => who === 'host' ? 'guest' : 'host';
const noPowers = () => ({ items: [], wide: { host: 0, guest: 0 }, small: { host: 0, guest: 0 }, shield: { host: false, guest: false }, smash: { host: false, guest: false } });
const calm = matchMedia('(prefers-reduced-motion: reduce)');

class Game {
  constructor() {
    this.host = room.isHost; this.solo = !!room.solo; this.far = this.solo ? FAR_SOLO : FAR;
    this.aim = null;
    $('game').classList.toggle('solo', this.solo); vis('b-pause', this.solo);
    this.me = this.host ? 'host' : 'guest';
    this.ball = { x: 0.5, y: 1, vx: 0, vy: 0 };
    this.pad = { host: 0.5, guest: 0.5 };
    this.score = { host: 0, guest: 0 };
    this.phase = 'count'; this.until = 0;
    this.owner = null;                 // who hit the ball last, for its colour
    this.power = noPowers(); this.hot = false; this.pace = 0;
    this.spawnIn = 3; this.itemId = 0; this.side = Math.random() < .5; this.lastKind = null;
    this.width = { host: PW, guest: PW }; this.toast = null; this.shieldAt = { host: -1e9, guest: -1e9 };
    this.trail = []; this.sparks = []; this.hitAt = { host: -1e9, guest: -1e9 }; this.flash = null; this.touched = false;
    this.snap = null; this.lastSend = 0; this.last = performance.now();
    this.cv = $('c'); this.ctx = this.cv.getContext('2d');
    this.resize(); addEventListener('resize', () => this.resize());
    const move = e => {
      const r = this.cv.getBoundingClientRect(), fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      this.pad[this.me] = this.host ? fx : 1 - fx; this.touched = true;
    };
    this.cv.addEventListener('pointerdown', move); this.cv.addEventListener('pointermove', move);
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
    if (this.host) this.serve(Math.random() < .5 ? 'host' : 'guest');
    this.hud();
  }
  resize() {
    const d = devicePixelRatio || 1;
    this.cv.width = innerWidth * d; this.cv.height = innerHeight * d;
    this.table = drawTable(this.cv.width, this.cv.height, d, this.solo);
    this.trail = []; this.sparks = [];
  }

  /* host only */
  limits() {
    const { start, gain, max } = SPEEDS[speed], k = this.solo ? SOLO_PACE : 1;
    return { start: start * k, gain, max: max * k };
  }
  serve(toward) {
    const t = room.now(), v = this.limits().start;
    this.owner = null; this.hot = false; this.pace = v;
    this.aim = null;                   // a new ball, so the computer has to look again
    this.power.items = []; this.spawnIn = 2 + Math.random() * 2; this.sharePower();
    this.ball = { x: 0.5, y: this.far.serve, vx: (Math.random() < .5 ? -1 : 1) * (0.18 + Math.random() * 0.22), vy: toward === 'host' ? -v : v };
    this.phase = 'count'; this.until = t + 1500;
    room.broadcast({ type: 'count', until: this.until, score: this.score });
  }
  step(h) {
    const b = this.ball;
    if (this.solo) this.think(h);
    b.x += b.vx * h; b.y += b.vy * h;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); this.sfx('wall', null, b); }
    if (b.x > 1 - R) { b.x = 1 - R; b.vx = -Math.abs(b.vx); this.sfx('wall', null, b); }
    if (b.vy < 0 && b.y - RY <= PY_HOST && b.y - RY > PY_HOST - 0.05 && Math.abs(b.x - this.pad.host) <= this.padWidth('host') / 2 + R) this.hit(1, this.pad.host, PY_HOST + RY);
    // A little extra reach for the guest: their paddle position is a few milliseconds old.
    if (b.vy > 0 && b.y + RY >= this.far.paddle && b.y + RY < this.far.paddle + 0.05 && Math.abs(b.x - this.pad.guest) <= this.padWidth('guest') / 2 + R * (this.solo ? 1 : 1.8)) this.hit(-1, this.pad.guest, this.far.paddle - RY);
    if (b.vy < 0 && b.y - RY <= SHIELD_Y && this.power.shield.host) this.block('host', 1, SHIELD_Y + RY);
    if (b.vy > 0 && b.y + RY >= this.far.shield && this.power.shield.guest) this.block('guest', -1, this.far.shield - RY);
    this.stepPowers(h);
    if (b.y < -0.03) this.point('guest');
    else if (b.y > this.far.goal) this.point('host');
  }
  // The computer's paddle: guess once per shot where the ball will land, then slide there at a limited speed.
  think(h) {
    const b = this.ball, { move, miss } = LEVELS[level];
    let to = 0.5;
    if (b.vy > 0) {
      if (this.aim === null) {
        let x = b.x + b.vx * (this.far.paddle - b.y) / b.vy;
        x = Math.abs((x - R) % (2 * (1 - 2 * R)));                 // fold the path back off the side walls
        x = R + Math.min(x, 2 * (1 - 2 * R) - x);
        this.aim = x + (Math.random() + Math.random() + Math.random() - 1.5) * 2 * miss;
      }
      to = this.aim;
    } else this.aim = null;
    const dx = to - this.pad.guest, most = move * h * (b.vy > 0 ? 1 : 0.5);
    this.pad.guest += Math.max(-most, Math.min(most, dx));
  }
  pause() {
    if (!this.solo || (this.phase !== 'play' && this.phase !== 'count')) return;
    this.phase = 'paused'; this.pausedAt = room.now(); this.until = 0;
    overlay('Paused', '', [['Quit', () => home(), true], ['Resume', () => this.resume()]]);
  }
  resume() {
    const now = room.now(), away = now + 1500 - this.pausedAt, p = this.power;
    // Power-up timers wait too.
    for (const i of p.items) { i.from += away; i.until += away; }
    for (const who of ['host', 'guest']) { p.wide[who] += away; p.small[who] += away; }
    closeOverlay(); this.phase = 'count'; this.until = now + 1500;
  }
  hit(dir, px, y) {
    const b = this.ball, who = dir === 1 ? 'host' : 'guest';
    const off = Math.max(-1, Math.min(1, (b.x - px) / (this.padWidth(who) / 2))), a = off * MAX_ANGLE;
    const { gain, max } = this.limits();
    // pace is the rally's own speed. A smash is a one-shot boost on top, so it doesn't speed up the rest of the rally.
    this.pace = Math.min(max, this.pace * gain);
    this.hot = this.power.smash[who];
    const v = this.pace * (this.hot ? SMASH : 1);
    b.vx = v * Math.sin(a) / ASPECT; b.vy = dir * v * Math.cos(a); b.y = y;
    this.owner = who;
    this.sfx('hit', who, b);
    if (this.hot) { this.power.smash[who] = false; this.sharePower(); this.sfx('smash', who, b); }
  }
  block(who, dir, y) {
    const b = this.ball;
    b.vy = dir * Math.abs(b.vy); b.y = y;
    this.owner = who;
    this.power.shield[who] = false; this.sharePower();
    this.sfx('shield', who, b);
  }
  stepPowers(h) {
    const b = this.ball, p = this.power, now = room.now();
    if (powers && (this.spawnIn -= h) <= 0) {
      this.spawnIn = 4 + Math.random() * 3;
      if (p.items.length < 2) this.spawn(now);
    }
    if (!p.items.length) return;
    const got = this.owner && p.items.find(i => Math.hypot((b.x - i.x) * ASPECT, b.y - i.y) < ITEM_R);
    const left = p.items.filter(i => i !== got && i.until > now);
    if (left.length === p.items.length) return;
    p.items = left;
    if (got) this.collect(got, this.owner, now);
    this.sharePower();
  }
  spawn(now) {
    const kinds = Object.keys(POWERS).filter(k => k !== this.lastKind && !this.power.items.some(i => i.kind === k));
    const kind = this.lastKind = kinds[Math.floor(Math.random() * kinds.length)];
    this.side = !this.side;            // take turns, so both phones get their share
    const y = this.solo ? 0.38 + Math.random() * 0.32 : 0.42 + Math.random() * 0.36;
    this.power.items.push({ id: ++this.itemId, kind, x: 0.2 + Math.random() * 0.6, y: this.side || this.solo ? y : 2 - y, from: now, until: now + ITEM_MS });
    this.sharePower();
  }
  collect(item, who, now) {
    const p = this.power, b = this.ball;
    if (item.kind === 'wide') p.wide[who] = now + EFFECT_MS;
    else if (item.kind === 'shrink') p.small[other(who)] = now + EFFECT_MS;
    else if (item.kind === 'slow') {
      const { start } = this.limits(), k = Math.min(1, start / Math.hypot(b.vx * ASPECT, b.vy));
      b.vx *= k; b.vy *= k; this.pace = start; this.hot = false;
    } else p[item.kind][who] = true;
    this.sfx('power', who, item, item.kind);
  }
  sharePower() { room.broadcast({ type: 'power', power: this.power }); }
  point(who) {
    this.score[who]++;
    this.lastLoser = who === 'host' ? 'guest' : 'host';
    if (this.score[who] >= WIN) {
      this.phase = 'over';
      room.broadcast({ type: 'over', score: this.score, by: who });
      this.effect('score', who);
      this.over();
    } else {
      this.sfx('score', who);
      this.serve(this.lastLoser);
    }
    this.hud();
  }
  sfx(name, by = null, at = null, kind = null) {
    const m = { type: 'sfx', name, by, x: at?.x, y: at?.y, kind };
    this.play(m);
    room.broadcast(m);
  }

  /* both */
  onMessage(m) {
    if (m.type === 'sfx') this.play(m);
    else if (m.type === 'power') this.power = m.power;
    else if (m.type === 'count') { this.phase = 'count'; this.until = m.until; this.score = m.score; this.hud(); closeOverlay(); }
    else if (m.type === 'over') { this.score = m.score; this.phase = 'over'; this.hud(); this.effect('score', m.by); this.over(); }
    else if (m.type === 'rematch') { this.score = { host: 0, guest: 0 }; this.hud(); closeOverlay(); }
  }
  padWidth(who, now = room.now()) {
    return PW * (this.power.wide[who] > now ? 1.5 : 1) * (this.power.small[who] > now ? 0.65 : 1);
  }
  play(m) {
    SFX[m.name]?.();
    if (m.name === 'power') this.toast = { t: performance.now(), mine: m.by === this.me, text: POWERS[m.kind][m.by === this.me ? 'you' : 'them'] };
    if (m.name === 'hit' && m.by === this.me) navigator.vibrate?.(12);
    this.effect(m.name, m.by, m.x, m.y);
  }
  // Sparks, paddle squash and the point flash. Only draws what happens on this phone's half.
  effect(name, by, x, y) {
    const rgb = by ? (by === this.me ? YOU : THEM) : INK, t = performance.now();
    if (name === 'score') { this.flash = { t, rgb }; return; }
    if (this.host ? y > 1 : y < 1) return;
    if (name === 'hit') this.hitAt[by] = t;
    if (name === 'shield') this.shieldAt[by] = t;
    if (calm.matches) return;
    const [px, py] = this.map(x, y), d = devicePixelRatio || 1, hit = name !== 'wall', all = name === 'power';
    // Paddle sparks fan into the court; wall sparks fan away from the wall.
    const aim = hit ? (by === this.me ? -1 : 1) * Math.PI / 2 : px < this.cv.width / 2 ? 0 : Math.PI;
    for (let i = hit ? 16 : 7; i--;) {
      const a = aim + (Math.random() - .5) * (all ? 6.3 : 2.6), v = (90 + Math.random() * (hit ? 260 : 130)) * d;
      this.sparks.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t, life: 220 + Math.random() * 260, rgb });
    }
  }
  map(x, y) {
    const W = this.cv.width, H = this.cv.height;
    return this.host ? [x * W, H - y * H] : [(1 - x) * W, H - (2 - y) * H];
  }
  onFast(buf) {
    if (this.host) { this.pad.guest = new Float32Array(buf)[0]; return; }
    const a = new Float64Array(buf);
    this.snap = { t: a[0], x: a[1], y: a[2], vx: a[3], vy: a[4], hostPad: a[5], phase: a[6], until: a[7] };
    this.owner = [null, 'host', 'guest'][a[8]] || null; this.hot = !!a[9];
    this.pad.host = this.snap.hostPad;
  }
  hud() {
    $('sc-you').textContent = this.score[this.me];
    $('sc-them').textContent = this.score[this.me === 'host' ? 'guest' : 'host'];
  }
  over() {
    const mine = this.score[this.me], theirs = this.score[this.me === 'host' ? 'guest' : 'host'];
    const won = mine > theirs;
    if (won) SFX.win();
    const actions = this.host
      ? [['Leave', () => home(), true], [this.solo ? 'Play again' : 'Rematch', () => { this.score = { host: 0, guest: 0 }; this.power = noPowers(); room.broadcast({ type: 'rematch', speed }); closeOverlay(); this.hud(); this.serve(this.lastLoser); }]]
      : [['Leave', () => home(), true]];
    overlay(won ? 'You win!' : this.solo ? 'Computer wins' : 'They win', `${mine} – ${theirs}` + (this.host ? '' : '. The host can start a rematch.'), actions);
    vis('ov-speed', this.host); vis('ov-powers', this.host); vis('ov-level', this.solo);
  }
  lost() {
    this.phase = 'paused';
    overlay('Lost the other phone', 'Keep both phones on the same Wi-Fi or hotspot, then pair again. The score is kept.',
      [['Quit', () => home(), true], ['Pair again', () => { closeOverlay(); startHost(true); }]]);
  }
  hostGone() {
    overlay('Lost the host', 'Pair again to carry on with the same score, or quit.',
      [['Quit', () => home(), true], ['Pair again', () => { closeOverlay(); startJoin(PfLink.loadSession(GAME)); }]]);
  }

  loop(t) {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    const now = room.now();
    if (this.host) {
      if (this.phase === 'count' && now >= this.until) this.phase = 'play';
      if (this.phase === 'play') { const n = Math.ceil(dt / (1 / 240)); for (let i = 0; i < n; i++) if (this.phase === 'play') this.step(dt / n); }
      if (t - this.lastSend > SEND_MS) {
        this.lastSend = t;
        const b = this.ball;
        room.sendFast(1, new Float64Array([now, b.x, b.y, b.vx, b.vy, this.pad.host, this.phase === 'play' ? 1 : 0, this.until, this.owner === 'host' ? 1 : this.owner ? 2 : 0, this.hot ? 1 : 0]));
      }
    } else {
      if (t - this.lastSend > SEND_MS) { this.lastSend = t; room.sendFast(0, new Float32Array([this.pad.guest])); }
      const s = this.snap;
      if (s) {
        const age = s.phase ? Math.min(0.12, Math.max(0, (now - s.t) / 1000)) : 0;
        let x = s.x + s.vx * age;
        if (x < R) x = 2 * R - x; if (x > 1 - R) x = 2 * (1 - R) - x;
        this.ball = { x, y: s.y + s.vy * age, vx: s.vx, vy: s.vy };
        if (this.phase !== 'over') this.until = s.until;
      }
    }
    this.draw(now, t, dt);
  }

  draw(now, t, dt) {
    const { ctx: c, cv } = this, W = cv.width, H = cv.height, d = devicePixelRatio || 1;
    if (W > H) {
      c.fillStyle = '#14110f'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#f3ece6'; c.font = `600 ${18 * d}px system-ui`; c.textAlign = 'center';
      c.fillText('Turn your phone upright', W / 2, H / 2); return;
    }
    c.drawImage(this.table, 0, 0);
    const b = this.ball, [bx, by] = this.map(b.x, b.y), r = R * W;
    const ballRgb = this.owner ? (this.owner === this.me ? YOU : THEM) : INK;

    // The seam glows as the ball gets close to the other phone.
    const near = Math.max(0, 1 - Math.abs(b.y - 1) / 0.35);
    const g = c.createLinearGradient(0, 0, 0, 90 * d);
    g.addColorStop(0, `rgba(${ballRgb},${0.12 + near * 0.4})`); g.addColorStop(1, `rgba(${ballRgb},0)`);
    if (!this.solo) {
      c.fillStyle = g; c.fillRect(0, 0, W, 90 * d);
      c.fillStyle = `rgba(${INK},${0.35 + near * 0.6})`; c.fillRect(0, 0, W, 2.5 * d);
    }

    // Power-ups on this phone's half.
    for (const i of this.power.items) if (this.host ? i.y < 1 : i.y > 1) drawItem(c, ...this.map(i.x, i.y), d, i, now);

    if (this.solo) this.drawSide('guest', now, t, dt);
    this.drawSide(this.me, now, t, dt);
    const [px, py] = this.map(this.pad[this.me], this.host ? PY_HOST : PY_GUEST);

    // Thumb strip: a grip that follows the paddle.
    const ty = (py + 30 * d + H) / 2, pulse = this.touched || calm.matches ? 0 : (1 + Math.sin(t / 260)) / 2;
    c.fillStyle = `rgba(${YOU},${0.12 + pulse * 0.14})`; c.beginPath(); c.arc(px, ty, 27 * d, 0, 7); c.fill();
    c.strokeStyle = `rgba(${YOU},${0.45 + pulse * 0.4})`; c.lineWidth = 2 * d; c.lineCap = c.lineJoin = 'round';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(px + s * 8 * d, ty - 6 * d); c.lineTo(px + s * 14 * d, ty); c.lineTo(px + s * 8 * d, ty + 6 * d); c.stroke(); }

    // Ball and its tapered trail. Points are dropped by age, so it looks the same at any frame rate.
    const last = this.trail.at(-1);
    if (this.phase !== 'play' && this.phase !== 'count') this.trail = [];
    else {
      if (last && Math.hypot(last.x - bx, last.y - by) > H * 0.3) this.trail = [];
      this.trail.push({ x: bx, y: by, t });
      while (t - this.trail[0].t > TRAIL_MS) this.trail.shift();
      c.lineCap = 'butt';            // round ends would overlap and look beaded
      for (let i = 1; i < this.trail.length; i++) {
        const p = this.trail[i - 1], q = this.trail[i], f = 1 - (t - q.t) / TRAIL_MS;
        c.strokeStyle = `rgba(${ballRgb},${f * f * 0.4})`; c.lineWidth = r * 1.8 * f;
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
      }
      if (this.hot) glow(c, bx, by, r * 7, r * 7, GOLD, 0.8);
      glow(c, bx, by, r * 4, r * 4, ballRgb, 0.6);
      c.fillStyle = `rgb(${ballRgb})`; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(bx, by, r * 0.55, 0, 7); c.fill();
    }

    // Sparks.
    this.sparks = this.sparks.filter(s => t - s.t < s.life);
    c.lineCap = 'round';
    const drag = Math.exp(-4 * dt);
    for (const s of this.sparks) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= drag; s.vy *= drag;
      c.strokeStyle = `rgba(${s.rgb},${1 - (t - s.t) / s.life})`; c.lineWidth = 2.2 * d;
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); c.stroke();
    }

    // What was just collected, and by whom.
    if (this.toast) {
      const f = 1 - (t - this.toast.t) / 1500;
      if (f <= 0) this.toast = null;
      else {
        c.font = `700 ${22 * d}px system-ui`; c.textAlign = 'center';
        c.fillStyle = `rgba(${this.toast.mine ? YOU : THEM},${Math.min(1, f * 2.5)})`;
        c.fillText(this.toast.text, W / 2, H * 0.62);
      }
    }

    // Point flash, in the colour of whoever scored.
    if (this.flash) {
      const f = Math.min(1, 1 - (t - this.flash.t) / 600);
      if (f <= 0) this.flash = null;
      else { c.fillStyle = `rgba(${this.flash.rgb},${f * f * (calm.matches ? 0.12 : 0.38)})`; c.fillRect(0, 0, W, H); }
    }

    // Countdown.
    const left = this.until - now;
    $('count').textContent = (this.phase !== 'over' && left > 0) ? Math.ceil(left / 1000) : '';
  }

  // One player's shield and paddle. In a two-phone game only your own is on this screen.
  drawSide(who, now, t, dt) {
    const { ctx: c, cv } = this, W = cv.width, d = devicePixelRatio || 1, mine = who === this.me;
    const rgb = mine ? YOU : THEM, down = mine ? 1 : -1; // which way is "behind" the paddle
    const nearSide = who === 'host';

    // Shield, waiting behind the paddle; it bursts when it saves a point.
    const burst = Math.max(0, Math.min(1, 1 - (t - this.shieldAt[who]) / 350));
    if (this.power.shield[who] || burst) {
      const sy = this.map(0, nearSide ? SHIELD_Y : this.far.shield)[1], al = this.power.shield[who] ? 0.9 : burst;
      glow(c, W / 2, sy, W * 0.7, (18 + burst * 30) * d, GOLD, 0.45 * al);
      c.fillStyle = `rgba(${GOLD},${al})`; c.fillRect(0, sy - 2 * d, W, 4 * d);
    }

    // The paddle squashes and brightens for a moment when it hits the ball.
    const [px, py] = this.map(this.pad[who], nearSide ? PY_HOST : this.far.paddle);
    const k = Math.min(1, Math.max(0, 1 - (t - this.hitAt[who]) / 180)), sq = calm.matches ? 0 : k * k;
    this.width[who] += (this.padWidth(who, now) - this.width[who]) * (1 - Math.exp(-14 * dt));
    const armed = this.power.smash[who];
    const pw = this.width[who] * W * (1 + sq * 0.1), ph = 14 * d * (1 - sq * 0.4), top = py - ph / 2 + down * sq * 2 * d;
    glow(c, px, py, pw * 0.75, 46 * d, armed ? GOLD : rgb, (armed ? 0.7 : 0.4) + k * 0.3);
    const pg = c.createLinearGradient(0, top, 0, top + ph), shades = mine ? ['#ffc08f', '#ff8a45', '#e2591a'] : ['#a5efea', '#4fd8d1', '#219a94'];
    pg.addColorStop(0, shades[0]); pg.addColorStop(0.35, shades[1]); pg.addColorStop(1, shades[2]);
    c.fillStyle = pg; c.beginPath(); c.roundRect(px - pw / 2, top, pw, ph, ph / 2); c.fill();
    if (k) { c.fillStyle = `rgba(255,255,255,${k * 0.6})`; c.fill(); }
    if (armed) { c.strokeStyle = `rgb(${GOLD})`; c.lineWidth = 2.5 * d; c.stroke(); }
  }
}

// A gold disc with a dark symbol. It pops in, breathes gently and blinks before it goes.
function drawItem(c, x, y, d, item, now) {
  const age = now - item.from, left = item.until - now;
  if (left <= 0) return;
  const pop = Math.min(1, Math.max(0, age / 200)), breathe = calm.matches ? 1 : 1 + Math.sin(now / 300) * 0.04;
  c.save();
  if (left < 2500 && Math.floor(left / 250) % 2) c.globalAlpha = 0.35;
  glow(c, x, y, 46 * d * pop, 46 * d * pop, GOLD, 0.5);
  c.translate(x, y); c.scale(d * pop * breathe, d * pop * breathe);
  const g = c.createLinearGradient(0, -22, 0, 22); g.addColorStop(0, '#ffe9a6'); g.addColorStop(1, '#f0b429');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill();
  c.strokeStyle = c.fillStyle = '#3a2405'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round';
  c.stroke(new Path2D(ICONS[item.kind]));
  c.restore();
}
// Symbols on a 24-unit grid centred on 0,0.
const ICONS = {
  wide: 'M-12 0H12M-7 -5L-12 0L-7 5M7 -5L12 0L7 5',
  shrink: 'M-13 0H-3M-8 -5L-3 0L-8 5M13 0H3M8 -5L3 0L8 5',
  shield: 'M0 -12L10 -8V0C10 6 5 10 0 13C-5 10 -10 6 -10 0V-8Z',
  smash: 'M3 -13L-8 2H0L-3 13L8 -2H0Z',
  slow: 'M11 0A11 11 0 1 1 -11 0A11 11 0 1 1 11 0M0 -6V0L4 3',
};

// A soft oval of light. Cheaper on phones than canvas shadows.
function glow(c, x, y, rx, ry, rgb, alpha) {
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(0.4, `rgba(${rgb},${alpha * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}

// The table never changes during play, so it is drawn once per screen size.
function drawTable(W, H, d, solo) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), line = (1 - PY_HOST) * H, m = 10 * d;
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#152a2c'); bg.addColorStop(0.45, '#1b1a1c'); bg.addColorStop(1, '#2b1a12');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  // Fine grid.
  c.strokeStyle = `rgba(${INK},.045)`; c.lineWidth = d;
  const cell = W / 10;
  c.beginPath();
  for (let x = cell; x < W - 1; x += cell) { c.moveTo(x, 0); c.lineTo(x, line); }
  for (let y = cell; y < line; y += cell) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
  // Court markings: a centre circle shared by both phones, a centre line and a goal arc.
  c.strokeStyle = `rgba(${INK},.16)`; c.lineWidth = 2 * d;
  const far = solo ? (1 - FAR_SOLO.paddle) * H : 0;
  c.beginPath(); c.arc(W / 2, far, W * 0.3, 0, Math.PI); c.stroke();
  c.beginPath(); c.arc(W / 2, line, W * 0.3, Math.PI, 0); c.stroke();
  c.setLineDash([10 * d, 12 * d]); c.beginPath(); 
  if (solo) { c.moveTo(0, (far + line) / 2); c.lineTo(W, (far + line) / 2); }
  else { c.moveTo(W / 2, W * 0.3); c.lineTo(W / 2, line - W * 0.3); }
  c.stroke(); c.setLineDash([]);
  // Glowing side rails.
  for (const s of [0, 1]) {
    const x = s ? W : 0, g = c.createLinearGradient(x, 0, s ? W - m * 1.6 : m * 1.6, 0);
    g.addColorStop(0, `rgba(${INK},.18)`); g.addColorStop(1, `rgba(${INK},0)`);
    c.fillStyle = g; c.fillRect(s ? W - m * 1.6 : 0, 0, m * 1.6, line);
  }
  // Thumb strip.
  const y = (1 - SHIELD_Y) * H;
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y, W, H - y);
  c.fillStyle = `rgba(${YOU},.22)`; c.fillRect(0, y, W, 1.5 * d);
  return cv;
}

async function startGame() {
  show('game'); closeOverlay();
  if (!game) game = new Game();
  releaseWake?.(); releaseWake = await PfLink.keepAwake();
}

// A camera app opened the game from an invite code: go straight to joining.
const invited = PfLink.openedInvite();
if (invited) startJoin(null, invited);

// Testing hook: lets the automated tests drive the game.
window.__edgePong = { get room() { return room; }, get game() { return game; }, get invite() { return invite; }, get reply() { return lastReply; } };
