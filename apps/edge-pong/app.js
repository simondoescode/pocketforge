// Edge Pong — two phones top to top, one ball crossing between them.
// Uses pf-link for pairing (QR codes, no server) and the connection.
import PfLink from './pf-link.js';
import qrcode from './vendor/qrcode.mjs';
import jsQR from './vendor/jsqr.mjs';

const BUILD = 'edge-pong-1';         // keep in step with VERSION in sw.js
const GAME = 'edge-pong';
const WIN = 7;
const TRANSPORT = new URLSearchParams(location.search).has('local') ? 'local' : 'rtc'; // ?local = two tabs on one computer

const $ = id => document.getElementById(id);
const show = id => { for (const s of document.querySelectorAll('.screen, #game')) s.hidden = s.id !== id; };
const status = (el, text, err = false) => { $(el).textContent = text || ''; $(el).classList.toggle('err', !!err); };
const vis = (id, on) => { $(id).hidden = !on; };

let lastReply = null;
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
    if (m.type === 'start') startGame();
    else game?.onMessage(m);
  });
  room.on('fast', (from, data) => game?.onFast(data));
}

function goLobby() {
  stopScan();
  show('s-lobby');
  vis('l-start', room.isHost); vis('l-wait', !room.isHost);
  $('l-info').innerHTML = room.isHost ? 'You’re the <b style="color:var(--you)">orange</b> paddle. Tap Start when you’re both ready.'
                                      : 'You’re the <b style="color:var(--you)">orange</b> paddle on this phone.';
}
$('l-start').onclick = () => { room.broadcast({ type: 'start' }); startGame(); };
$('l-leave').onclick = () => home();

function home() {
  stopScan(); invite?.cancel?.();
  if (room && !room.closed) room.leave();
  location.href = location.pathname + location.search;
}

$('b-host').onclick = () => startHost();
$('b-join').onclick = () => startJoin();

function overlay(title, text, actions = [], qrText = null) {
  vis('ov', true);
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

const PW = 0.26, R = 0.024, PY_HOST = 0.07, PY_GUEST = 1.93, SPEED0 = 0.85, MAXSPEED = 2.6, SEND_MS = 33;

class Game {
  constructor() {
    this.host = room.isHost;
    this.me = this.host ? 'host' : 'guest';
    this.ball = { x: 0.5, y: 1, vx: 0, vy: 0 };
    this.pad = { host: 0.5, guest: 0.5 };
    this.score = { host: 0, guest: 0 };
    this.phase = 'count'; this.until = 0;
    this.trail = [];
    this.snap = null; this.lastSend = 0; this.last = performance.now();
    this.cv = $('c'); this.ctx = this.cv.getContext('2d');
    this.resize(); addEventListener('resize', () => this.resize());
    const move = e => {
      const r = this.cv.getBoundingClientRect(), fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      this.pad[this.me] = this.host ? fx : 1 - fx;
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
  }

  /* host only */
  serve(toward) {
    const t = room.now();
    this.ball = { x: 0.5, y: 1, vx: (Math.random() < .5 ? -1 : 1) * (0.18 + Math.random() * 0.22), vy: toward === 'host' ? -SPEED0 : SPEED0 };
    this.phase = 'count'; this.until = t + 1500;
    room.broadcast({ type: 'count', until: this.until, score: this.score });
  }
  step(h) {
    const b = this.ball;
    b.x += b.vx * h; b.y += b.vy * h;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); this.sfx('wall'); }
    if (b.x > 1 - R) { b.x = 1 - R; b.vx = -Math.abs(b.vx); this.sfx('wall'); }
    if (b.vy < 0 && b.y - R <= PY_HOST && b.y - R > PY_HOST - 0.05 && Math.abs(b.x - this.pad.host) <= PW / 2 + R) this.hit(1, this.pad.host, PY_HOST + R);
    // A little extra reach for the guest: their paddle position is a few milliseconds old.
    if (b.vy > 0 && b.y + R >= PY_GUEST && b.y + R < PY_GUEST + 0.05 && Math.abs(b.x - this.pad.guest) <= PW / 2 + R * 1.8) this.hit(-1, this.pad.guest, PY_GUEST - R);
    if (b.y < -0.12) this.point('guest');
    else if (b.y > 2.12) this.point('host');
  }
  hit(dir, px, y) {
    const b = this.ball, off = Math.max(-1, Math.min(1, (b.x - px) / (PW / 2)));
    const speed = Math.min(MAXSPEED, Math.hypot(b.vx, b.vy) * 1.06), a = off * 55 * Math.PI / 180;
    b.vx = speed * Math.sin(a); b.vy = dir * speed * Math.cos(a); b.y = y;
    this.sfx('hit', dir === 1 ? 'host' : 'guest');
  }
  point(who) {
    this.score[who]++;
    this.lastLoser = who === 'host' ? 'guest' : 'host';
    if (this.score[who] >= WIN) {
      this.phase = 'over';
      room.broadcast({ type: 'over', score: this.score });
      this.over();
    } else {
      this.sfx('score');
      this.serve(this.lastLoser);
    }
    this.hud();
  }
  sfx(name, by) {
    SFX[name]?.();
    if (by === this.me) navigator.vibrate?.(12);
    room.broadcast({ type: 'sfx', name, by });
  }

  /* both */
  onMessage(m) {
    if (m.type === 'sfx') { SFX[m.name]?.(); if (m.by === this.me) navigator.vibrate?.(12); }
    else if (m.type === 'count') { this.phase = 'count'; this.until = m.until; this.score = m.score; this.hud(); closeOverlay(); }
    else if (m.type === 'over') { this.score = m.score; this.phase = 'over'; this.hud(); this.over(); }
    else if (m.type === 'rematch') { this.score = { host: 0, guest: 0 }; this.hud(); closeOverlay(); }
  }
  onFast(buf) {
    if (this.host) { this.pad.guest = new Float32Array(buf)[0]; return; }
    const a = new Float64Array(buf);
    this.snap = { t: a[0], x: a[1], y: a[2], vx: a[3], vy: a[4], hostPad: a[5], phase: a[6], until: a[7] };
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
      ? [['Leave', () => home(), true], ['Rematch', () => { this.score = { host: 0, guest: 0 }; room.broadcast({ type: 'rematch' }); closeOverlay(); this.hud(); this.serve(this.lastLoser); }]]
      : [['Leave', () => home(), true]];
    overlay(won ? 'You win!' : 'They win', `${mine} – ${theirs}` + (this.host ? '' : '. The host can start a rematch.'), actions);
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
        room.sendFast(1, new Float64Array([now, b.x, b.y, b.vx, b.vy, this.pad.host, this.phase === 'play' ? 1 : 0, this.until]));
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
    this.draw(now);
  }

  draw(now) {
    const { ctx: c, cv } = this, W = cv.width, H = cv.height, d = devicePixelRatio || 1;
    const map = (x, y) => this.host ? [x * W, H - y * H] : [(1 - x) * W, H - (2 - y) * H];
    c.fillStyle = '#14110f'; c.fillRect(0, 0, W, H);
    if (W > H) {
      c.fillStyle = '#f3ece6'; c.font = `600 ${18 * d}px system-ui`; c.textAlign = 'center';
      c.fillText('Turn your phone upright', W / 2, H / 2); return;
    }
    const b = this.ball, [bx, by] = map(b.x, b.y), r = R * W;
    // Side walls and the seam: the seam glows as the ball gets close to the other phone.
    c.strokeStyle = '#2c2420'; c.lineWidth = 2 * d;
    c.beginPath(); c.moveTo(d, 0); c.lineTo(d, H); c.moveTo(W - d, 0); c.lineTo(W - d, H); c.stroke();
    const near = Math.max(0, 1 - Math.abs(b.y - 1) / 0.35);
    const g = c.createLinearGradient(0, 0, 0, 60 * d);
    g.addColorStop(0, `rgba(63,208,201,${0.18 + near * 0.6})`); g.addColorStop(1, 'rgba(63,208,201,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, 60 * d);
    c.setLineDash([8 * d, 10 * d]); c.strokeStyle = `rgba(243,236,230,${0.2 + near * 0.5})`;
    c.beginPath(); c.moveTo(0, 2 * d); c.lineTo(W, 2 * d); c.stroke(); c.setLineDash([]);
    // My paddle.
    const py = this.host ? PY_HOST : PY_GUEST, [px, pyy] = map(this.pad[this.me], py);
    c.shadowColor = '#ff7a2f'; c.shadowBlur = 18 * d; c.fillStyle = '#ff7a2f';
    const pw = PW * W, ph = 12 * d;
    c.beginPath(); c.roundRect(px - pw / 2, pyy - ph / 2, pw, ph, ph / 2); c.fill();
    // Ball and trail, only while it's on this phone.
    const onMine = this.host ? b.y < 1 + R * 2 : b.y > 1 - R * 2;
    if (onMine && this.phase !== 'over') {
      this.trail.push([bx, by]); if (this.trail.length > 10) this.trail.shift();
      c.shadowBlur = 0;
      this.trail.forEach(([tx, ty], i) => { c.fillStyle = `rgba(243,236,230,${i / 40})`; c.beginPath(); c.arc(tx, ty, r * (0.4 + i / 20), 0, 7); c.fill(); });
      c.shadowColor = '#f3ece6'; c.shadowBlur = 20 * d; c.fillStyle = '#f3ece6';
      c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill();
    } else this.trail = [];
    c.shadowBlur = 0;
    // Countdown.
    const left = this.until - now;
    $('count').textContent = (this.phase !== 'over' && left > 0) ? Math.ceil(left / 1000) : '';
  }
}

async function startGame() {
  show('game'); closeOverlay();
  if (!game) game = new Game();
  releaseWake?.(); releaseWake = await PfLink.keepAwake();
}

// Testing hook: lets the automated tests drive the game.
window.__edgePong = { get room() { return room; }, get game() { return game; }, get invite() { return invite; }, get reply() { return lastReply; } };
