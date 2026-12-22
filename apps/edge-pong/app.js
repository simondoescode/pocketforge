// Edge Pong — two phones top to top, one ball crossing between them.
// Uses pf-link for pairing (QR codes, no server) and the connection.
import PfLink from './pf-link.js';
import qrcode from './vendor/qrcode.mjs';
import jsQR from './vendor/jsqr.mjs';

const BUILD = 'edge-pong-3';         // keep in step with VERSION in sw.js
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
let room = null, invite = null, game = null, scanner = null, releaseWake = null;

/* ---------------------------------------------------------------- QR in and out */

function drawQr(canvas, text) {
  const qr = qrcode(0, 'L');
  qr.addData(text, /^[0-9A-Z $%*+\-./:]*$/.test(text) ? 'Alphanumeric' : 'Byte');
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
  video.srcObject = stream;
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
  ['h-confirm', 'h-hotspot', 'h-scanner', 'h-paste'].forEach(id => vis(id, false));
  if (!existing) {
    room = PfLink.host({ game: GAME, build: BUILD, name: 'Host', maxPlayers: 2, transport: TRANSPORT });
    room.on('request', onRequest);
    room.on('joined', () => goLobby());
    room.on('rejoined', () => { stopScan(); if (game) resumeAfterRejoin(); else goLobby(); });
    room.on('lost', () => game?.lost());
    room.on('version-mismatch', () => status('h-status', 'The other phone has a different version. Reload Edge Pong on both phones.', true));
    bindRoom();
  }
  await warmCamera();
  await makeInvite();
}

// Phones only put their real local address in the pairing code once the page has
// camera permission (otherwise they use a masked .local name some routers block).
// The host needs the camera to scan the reply anyway, so ask up front.
async function warmCamera() {
  if (TRANSPORT !== 'rtc' || !navigator.mediaDevices?.getUserMedia) return;
  status('h-status', 'Allow the camera so you can scan their reply.');
  try { (await navigator.mediaDevices.getUserMedia({ video: true, audio: false })).getTracks().forEach(t => t.stop()); }
  catch {}
}

async function makeInvite() {
  vis('h-invite', true); vis('h-reply', true); vis('h-hotspot', false); vis('h-confirm', false);
  status('h-status', 'Getting ready…');
  invite?.cancel?.();
  invite = await room.invite();
  if (TRANSPORT === 'rtc' && invite.candidates === 0) return hotspot();
  drawQr($('h-qr'), invite.qr);
  status('h-status', '');
}

function hotspot() {
  vis('h-invite', false); vis('h-reply', false); vis('h-scanner', false); vis('h-hotspot', true);
  status('h-status', '');
}

async function hostReply(code) {
  status('h-status', 'Connecting…');
  try { await invite.accept(code); status('h-status', 'Connected. Checking the codes…'); }
  catch (e) {
    if (/same Wi-Fi/.test(e.message)) hotspot();
    else status('h-status', e.message, true);
  }
}

function onRequest(req) {
  vis('h-invite', false); vis('h-reply', false); vis('h-scanner', false); vis('h-confirm', true);
  $('h-emoji').textContent = req.emoji;
  status('h-status', '');
  $('h-yes').onclick = () => { vis('h-confirm', false); status('h-status', 'Joining…'); req.admit(); };
  $('h-no').onclick = () => { req.reject(); status('h-status', 'Cancelled. Start again with a fresh code.'); makeInvite(); };
}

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
$('h-back').onclick = () => home();

/* ---------------------------------------------------------------- Guest */

async function startJoin(rejoin) {
  show('s-join');
  vis('j-scan', true); vis('j-reply', false); vis('j-confirm', false); vis('j-paste', false);
  status('j-status', '');
  room = PfLink.guest({ game: GAME, build: BUILD, name: 'Guest', transport: TRANSPORT, rejoin: rejoin || null });
  room.on('paired', emoji => { vis('j-reply', false); vis('j-confirm', true); $('j-emoji').textContent = emoji; status('j-status', ''); });
  room.on('welcome', w => {
    PfLink.saveSession(GAME, { sessionId: w.sessionId, seat: w.seat });
    if (game) resumeAfterRejoin(); else goLobby();
  });
  room.on('rejected', reason => {
    vis('j-confirm', false); vis('j-scan', true); vis('j-reply', false);
    const msg = { version: 'This phone has a different version of Edge Pong. Reload it on both phones.',
                  full: 'That game is already full.', declined: 'The host said the codes didn’t match. Try again.' }[reason] || 'Could not join.';
    status('j-status', msg, true);
    if (reason === 'version') updateAndReload();
  });
  room.on('closed', () => game?.hostGone());
  room.on('host-changed', () => { if (game && !room.isHost) game.hostGone(); });
  bindRoom();
  scanInvite();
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
    vis('j-scan', false); vis('j-reply', true);
    drawQr($('j-qr'), codes.qr);
    $('j-copy').onclick = () => copy(codes.text, 'j-status');
    status('j-status', '');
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
  stopScan();
  show('s-lobby');
  vis('l-start', room.isHost); vis('l-speed', room.isHost); vis('l-wait', !room.isHost);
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
  for (const b of document.querySelectorAll('.speeds button')) b.setAttribute('aria-pressed', b.dataset.speed === name);
  $('l-wait').textContent = `${SPEEDS[name].label} speed. Waiting for the host to start…`;
}
function chooseSpeed(name) {
  setSpeed(name);
  try { localStorage.setItem('edge-pong-speed', name); } catch {}
  room.broadcast({ type: 'speed', speed: name });
}
for (const b of document.querySelectorAll('.speeds button')) b.onclick = () => chooseSpeed(b.dataset.speed);

function home() {
  stopScan(); invite?.cancel?.();
  if (room && !room.closed) room.leave();
  location.href = location.pathname + location.search;
}

$('b-host').onclick = () => startHost();
$('b-join').onclick = () => startJoin();

function overlay(title, text, actions = [], qrText = null) {
  vis('ov', true); vis('ov-speed', false);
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
const SFX = { hit: () => beep(660), wall: () => beep(440, 40), score: () => { beep(330, 120, 'triangle', .1); setTimeout(() => beep(220, 180, 'triangle', .1), 120); }, win: () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 160, 'triangle', .1), i * 140)) };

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
const INK = '243,236,230', YOU = '255,122,47', THEM = '63,208,201';
const TRAIL_MS = 260;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

class Game {
  constructor() {
    this.host = room.isHost;
    this.me = this.host ? 'host' : 'guest';
    this.ball = { x: 0.5, y: 1, vx: 0, vy: 0 };
    this.pad = { host: 0.5, guest: 0.5 };
    this.score = { host: 0, guest: 0 };
    this.phase = 'count'; this.until = 0;
    this.owner = null;                 // who hit the ball last, for its colour
    this.trail = []; this.sparks = []; this.hitAt = -1e9; this.flash = null; this.touched = false;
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
    this.table = drawTable(this.cv.width, this.cv.height, d);
    this.trail = []; this.sparks = [];
  }

  /* host only */
  serve(toward) {
    const t = room.now(), v = SPEEDS[speed].start;
    this.owner = null;
    this.ball = { x: 0.5, y: 1, vx: (Math.random() < .5 ? -1 : 1) * (0.18 + Math.random() * 0.22), vy: toward === 'host' ? -v : v };
    this.phase = 'count'; this.until = t + 1500;
    room.broadcast({ type: 'count', until: this.until, score: this.score });
  }
  step(h) {
    const b = this.ball;
    b.x += b.vx * h; b.y += b.vy * h;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); this.sfx('wall', null, b); }
    if (b.x > 1 - R) { b.x = 1 - R; b.vx = -Math.abs(b.vx); this.sfx('wall', null, b); }
    if (b.vy < 0 && b.y - RY <= PY_HOST && b.y - RY > PY_HOST - 0.05 && Math.abs(b.x - this.pad.host) <= PW / 2 + R) this.hit(1, this.pad.host, PY_HOST + RY);
    // A little extra reach for the guest: their paddle position is a few milliseconds old.
    if (b.vy > 0 && b.y + RY >= PY_GUEST && b.y + RY < PY_GUEST + 0.05 && Math.abs(b.x - this.pad.guest) <= PW / 2 + R * 1.8) this.hit(-1, this.pad.guest, PY_GUEST - RY);
    if (b.y < -0.03) this.point('guest');
    else if (b.y > 2.03) this.point('host');
  }
  hit(dir, px, y) {
    const b = this.ball, off = Math.max(-1, Math.min(1, (b.x - px) / (PW / 2)));
    const { gain, max } = SPEEDS[speed];
    const v = Math.min(max, Math.hypot(b.vx * ASPECT, b.vy) * gain), a = off * MAX_ANGLE;
    b.vx = v * Math.sin(a) / ASPECT; b.vy = dir * v * Math.cos(a); b.y = y;
    this.owner = dir === 1 ? 'host' : 'guest';
    this.sfx('hit', this.owner, b);
  }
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
  sfx(name, by = null, at = null) {
    const m = { type: 'sfx', name, by, x: at?.x, y: at?.y };
    this.play(m);
    room.broadcast(m);
  }

  /* both */
  onMessage(m) {
    if (m.type === 'sfx') this.play(m);
    else if (m.type === 'count') { this.phase = 'count'; this.until = m.until; this.score = m.score; this.hud(); closeOverlay(); }
    else if (m.type === 'over') { this.score = m.score; this.phase = 'over'; this.hud(); this.effect('score', m.by); this.over(); }
    else if (m.type === 'rematch') { this.score = { host: 0, guest: 0 }; this.hud(); closeOverlay(); }
  }
  play(m) {
    SFX[m.name]?.();
    if (m.name === 'hit' && m.by === this.me) navigator.vibrate?.(12);
    this.effect(m.name, m.by, m.x, m.y);
  }
  // Sparks, paddle squash and the point flash. Only draws what happens on this phone's half.
  effect(name, by, x, y) {
    const rgb = by ? (by === this.me ? YOU : THEM) : INK, t = performance.now();
    if (name === 'score') { this.flash = { t, rgb }; return; }
    if (this.host ? y > 1 : y < 1) return;
    if (name === 'hit') this.hitAt = t;
    if (calm.matches) return;
    const [px, py] = this.map(x, y), d = devicePixelRatio || 1, hit = name === 'hit';
    // Paddle sparks fan upwards; wall sparks fan away from the wall.
    const aim = hit ? -Math.PI / 2 : px < this.cv.width / 2 ? 0 : Math.PI;
    for (let i = hit ? 16 : 7; i--;) {
      const a = aim + (Math.random() - .5) * 2.6, v = (90 + Math.random() * (hit ? 260 : 130)) * d;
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
    this.owner = [null, 'host', 'guest'][a[8]] || null;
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
      ? [['Leave', () => home(), true], ['Rematch', () => { this.score = { host: 0, guest: 0 }; room.broadcast({ type: 'rematch', speed }); closeOverlay(); this.hud(); this.serve(this.lastLoser); }]]
      : [['Leave', () => home(), true]];
    overlay(won ? 'You win!' : 'They win', `${mine} – ${theirs}` + (this.host ? '' : '. The host can start a rematch.'), actions);
    vis('ov-speed', this.host);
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
        room.sendFast(1, new Float64Array([now, b.x, b.y, b.vx, b.vy, this.pad.host, this.phase === 'play' ? 1 : 0, this.until, this.owner === 'host' ? 1 : this.owner ? 2 : 0]));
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
    c.fillStyle = g; c.fillRect(0, 0, W, 90 * d);
    c.fillStyle = `rgba(${INK},${0.35 + near * 0.6})`; c.fillRect(0, 0, W, 2.5 * d);

    // My paddle: squashes and brightens for a moment when it hits the ball.
    const [px, py] = this.map(this.pad[this.me], this.host ? PY_HOST : PY_GUEST);
    const k = Math.min(1, Math.max(0, 1 - (t - this.hitAt) / 180)), sq = calm.matches ? 0 : k * k;
    const pw = PW * W * (1 + sq * 0.1), ph = 14 * d * (1 - sq * 0.4), top = py - 7 * d + sq * 5 * d;
    glow(c, px, py, pw * 0.75, 46 * d, YOU, 0.4 + k * 0.4);
    const pg = c.createLinearGradient(0, top, 0, top + ph);
    pg.addColorStop(0, '#ffc08f'); pg.addColorStop(0.35, '#ff8a45'); pg.addColorStop(1, '#e2591a');
    c.fillStyle = pg; c.beginPath(); c.roundRect(px - pw / 2, top, pw, ph, ph / 2); c.fill();
    if (k) { c.fillStyle = `rgba(255,255,255,${k * 0.6})`; c.fill(); }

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
}

// A soft oval of light. Cheaper on phones than canvas shadows.
function glow(c, x, y, rx, ry, rgb, alpha) {
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(0.4, `rgba(${rgb},${alpha * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}

// The table never changes during play, so it is drawn once per screen size.
function drawTable(W, H, d) {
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
  c.beginPath(); c.arc(W / 2, 0, W * 0.3, 0, Math.PI); c.stroke();
  c.beginPath(); c.arc(W / 2, line, W * 0.3, Math.PI, 0); c.stroke();
  c.setLineDash([10 * d, 12 * d]); c.beginPath(); c.moveTo(W / 2, W * 0.3); c.lineTo(W / 2, line - W * 0.3); c.stroke(); c.setLineDash([]);
  // Glowing side rails.
  for (const s of [0, 1]) {
    const x = s ? W : 0, g = c.createLinearGradient(x, 0, s ? W - m * 1.6 : m * 1.6, 0);
    g.addColorStop(0, `rgba(${INK},.18)`); g.addColorStop(1, `rgba(${INK},0)`);
    c.fillStyle = g; c.fillRect(s ? W - m * 1.6 : 0, 0, m * 1.6, line);
  }
  // Thumb strip.
  const y = line + 30 * d;
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y, W, H - y);
  c.fillStyle = `rgba(${YOU},.22)`; c.fillRect(0, y, W, 1.5 * d);
  return cv;
}

async function startGame() {
  show('game'); closeOverlay();
  if (!game) game = new Game();
  releaseWake?.(); releaseWake = await PfLink.keepAwake();
}

// Testing hook: lets the automated tests drive the game.
window.__edgePong = { get room() { return room; }, get game() { return game; }, get invite() { return invite; }, get reply() { return lastReply; } };
