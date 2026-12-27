// Bluff Run tables: the card game against AI, and playing with friends' phones over pf-link.
// One MatchHost (match.js) runs the rules on the host phone; every phone (host included)
// runs a view that draws the tavern from its own seat.
import PfLink from './pf-link.js';
import Carry from './pf-carry.js';
import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';
import { MatchHost } from './match.js';
import { Table, rng, dieCount, TICS } from './engine.js';
import { RANK_NAME, MAX_PLAY } from './cards.js';
import { SPECIES, LOOKS, DEFAULT_AVATAR, portrait } from './characters.js';
import { sfx } from './sfx.js';
import { hintHtml, openingPick, quickRaises, revealText, countingDice } from './hints.js';

const GAME = 'bluff-run-table', BUILD = 'bluff-run-5';
const AI_POOL = [['Moss', 'cautious'], ['Vex', 'bluffer'], ['Abacus', 'statistician'], ['Parrot', 'copycat'], ['Juniper', 'statistician'], ['Bramble', 'bluffer'], ['Nettle', 'cautious'], ['Tansy', 'copycat'], ['Sorrel', 'bluffer'], ['Pip', 'cautious']];
const MAX_SEATS = 4;
const RANK_WORD = { K: 'KINGS', Q: 'QUEENS', A: 'ACES' };

/** ui: helpers from main.js (scene, panel, showScreen, hideScreen, toast, stamp, flash, bubble, buildTags, updateTags, setTable, faceSvg, dieSvg, showEmote, on, title, avatar, pause, FAST) */
export function createTables(ui) {
  const { scene, $, on } = ui;
  let mp = null;            // the current match on this phone
  const params = new URLSearchParams(location.search);
  const TRANSPORT = params.has('local') ? 'local' : 'rtc';

  /* ------------------------------------------------------------ QR in and out */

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
  let scanner = null;
  async function startScan(video, camera = 'environment') {
    stopScan();
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: camera }, audio: false });
    video.srcObject = stream; video.style.transform = camera === 'user' ? 'scaleX(-1)' : ''; await video.play().catch(() => {});
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    let alive = true, timer = 0;
    scanner = { stop: () => { alive = false; clearTimeout(timer); stream.getTracks().forEach(t => t.stop()); video.srcObject = null; } };
    const code = await new Promise(res => {
      const tick = () => {
        if (!alive) return;
        if (video.videoWidth) {
          const w = 480, h = Math.round(480 * video.videoHeight / video.videoWidth);
          cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h);
          const hit = jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
          if (hit && hit.data) { ui.buzz(30); return res(hit.data); }
        }
        timer = setTimeout(tick, 140);
      };
      tick();
    });
    stopScan();
    return code;
  }
  function stopScan() { scanner?.stop(); scanner = null; }
  async function warmCamera() { try { (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach(t => t.stop()); } catch {} }
  async function copy(text) { try { await navigator.clipboard.writeText(text); ui.toast('Code copied'); } catch { prompt('Copy this code', text); } }

  const me = () => ui.avatar() || DEFAULT_AVATAR;
  const myName = () => SPECIES[me().species].name;

  /* ------------------------------------------------------------ menus */

  function menu() {
    leaveRoom();
    ui.showScreen(`
      <h2 style="margin:10px 0 0;font:400 48px var(--head);text-align:center">Play with friends</h2>
      <p style="text-align:center;color:var(--soft);margin:0">Up to 4 phones at one table. Join by scanning a QR code. You need the same Wi-Fi or one phone’s hotspot, but not the internet.</p>
      <button class="btn" id="mp-host">Host a table</button>
      <button class="btn ghost" id="mp-join">Join a table</button>
      <button class="link" id="mp-back">Back</button>`);
    on('#mp-host', hostLobby);
    on('#mp-join', () => joinLobby());
    on('#mp-back', ui.title);
  }

  /* ------------------------------------------------------------ host lobby */

  async function hostLobby() {
    const room = PfLink.host({ game: GAME, build: BUILD, name: myName(), maxPlayers: MAX_SEATS, transport: TRANSPORT });
    mp = { room, me: 's0', hostSide: true, mode: 'dice', aiFill: true, players: new Map([['s0', { id: 's0', name: myName(), look: me() }]]) };
    let invite = null, carry = null, scanned = false, offline = false, facing = 'user';
    const render = () => {
      const list = [...mp.players.values()];
      ui.showScreen(`
        <h2 style="margin:0;font:400 44px var(--head);text-align:center">Your table</h2>
        <div class="card"><span class="tagline">Game</span>
          <div class="choices"><button class="choice ${mp.mode === 'dice' ? 'on' : ''}" data-mode="dice">🎲 Liar’s dice</button><button class="choice ${mp.mode === 'cards' ? 'on' : ''}" data-mode="cards">🃏 Liar’s cards</button></div>
          <label class="row" style="gap:8px"><input type="checkbox" id="mp-ai" ${mp.aiFill ? 'checked' : ''} style="width:22px;height:22px"> Fill empty seats with AI regulars</label>
        </div>
        <div class="card"><span class="tagline">At the table (${list.length}/${MAX_SEATS})</span>
          <div class="kit">${list.map(p => `<span class="pill"><img src="${portrait(p.look, 64)}" width="28" height="28" style="border-radius:50%">${p.name}${p.id === 's0' ? ' (you)' : ''}</span>`).join('')}</div></div>
        ${list.length < MAX_SEATS ? `<div class="card" id="mp-invite">
          <span class="tagline">Invite a phone</span>
          <p>Scan this with their phone’s camera. It opens Bluff Run there. Already in the game? Play with friends → Join, then scan.</p>
          <div style="background:#fff;border-radius:12px;padding:8px"><canvas id="mp-qr" style="width:100%;image-rendering:pixelated"></canvas></div>
          <div class="row"><button class="btn small ghost" id="mp-copy" style="flex:1">Copy code</button><button class="btn small" id="mp-scan" style="flex:1">Scan their code</button></div>
          <p id="mp-hold" hidden>Then hold their screen up to this one, so the camera can see their code.</p>
          <div class="scanner-box" id="mp-scanbox" hidden><video playsinline muted style="display:block;width:170px;aspect-ratio:1;object-fit:cover;margin:0 auto;border-radius:12px"></video><button class="link" id="mp-flip" style="width:100%">Switch camera</button></div>
          <button class="link" id="mp-paste-t">Paste their code instead</button>
          <div id="mp-paste" hidden><textarea id="mp-paste-text" placeholder="Paste their reply code" style="width:100%;min-height:70px;border-radius:10px;background:#120a06;color:var(--ink);border:1px solid var(--line);padding:8px"></textarea><button class="btn small" id="mp-paste-go" style="width:100%;margin-top:6px">Connect</button></div>
          <p class="msg" id="mp-status"></p>
        </div>` : ''}
        <button class="btn" id="mp-start" ${list.length < 2 && !mp.aiFill ? 'disabled' : ''}>Start · ${mp.mode === 'cards' ? 'cards' : 'dice'}</button>
        <button class="link" id="mp-leave">Close the table</button>`);
      for (const b of document.querySelectorAll('[data-mode]')) on(b, () => { mp.mode = b.dataset.mode; render(); });
      $('#mp-ai').onchange = e => { mp.aiFill = e.target.checked; render(); };
      on('#mp-leave', menu);
      on('#mp-start', () => hostStart());
      if (invite && $('#mp-qr')) { drawQr($('#mp-qr'), invite.qr); bindInvite(); if (offline) { $('#mp-hold').hidden = false; watch(); } }
    };
    const status = (t, err) => { const el = $('#mp-status'); if (el) { el.textContent = t || ''; el.classList.toggle('err', !!err); } };
    const accept = async code => {
      const inv = invite;
      status('Connecting…');
      try { await inv.accept(code); }
      catch (e) {
        if (invite !== inv) return;
        const far = /same Wi-Fi/.test(e.message);
        await newInvite(far);
        status(far ? 'No connection. Put both phones on the same Wi-Fi, or turn on this phone’s hotspot and have them join it. Then try again.' : e.message, true);
      }
    };
    // The front camera, so they can hold their phone up to this one. "Switch camera" uses the one on the back.
    const watch = async () => {
      const inv = invite, box = $('#mp-scanbox');
      box.hidden = false; $('#mp-scan').hidden = true;
      try { const code = await startScan(box.querySelector('video'), facing); box.hidden = true; $('#mp-scan').hidden = false; if (invite === inv) { scanned = true; accept(code); } }
      catch { box.hidden = true; $('#mp-scan').hidden = false; $('#mp-paste').hidden = false; status('Camera not available. Paste their code instead.', true); }
    };
    const bindInvite = () => {
      on('#mp-copy', () => copy(invite.text));
      on('#mp-paste-t', () => { $('#mp-paste').hidden = !$('#mp-paste').hidden; });
      on('#mp-paste-go', () => { scanned = true; accept($('#mp-paste-text').value); });
      on('#mp-scan', watch);
      on('#mp-flip', () => { facing = facing === 'user' ? 'environment' : 'user'; watch(); });
    };
    // With internet, a phone's reply arrives by itself (pf-carry) and the host is asked. Without, the front camera
    // reads it. Phones only share their plain Wi-Fi address once the camera is allowed, which also helps a second try.
    let turn = 0;
    const newInvite = async (ask = false) => {
      const now = ++turn, gone = () => now !== turn || mp?.room !== room;
      stopScan(); carry?.stop(); carry = null; invite?.cancel?.(); invite = mp.invite = null; scanned = false;
      if (mp.players.size >= MAX_SEATS) return render();
      if (ask && TRANSPORT === 'rtc') await warmCamera();
      if (gone()) return;
      const inv = await room.invite();
      if (gone()) return inv.cancel();
      if (TRANSPORT === 'rtc') {
        carry = mp.carry = Carry.wait(inv.text, code => { if (invite === inv) accept(code); });
        offline = !await carry.ready;
        if (gone()) return inv.cancel();
        // The code has to be made again after the camera is allowed.
        if (offline) { carry.stop(); if (!ask) { inv.cancel(); return newInvite(true); } }
      }
      invite = mp.invite = inv; render();
    };
    room.on('request', req => {
      carry?.stop();
      // A scanned or pasted reply is already a yes.
      if (scanned || req.rejoin) return req.admit();
      stopScan();
      const m = ui.modal('<h2></h2>',
        [['Not now', 'btn ghost', c => { c(); req.reject(); newInvite(); }], ['Let them in', 'btn', c => { c(); req.admit(); }]]);
      m.querySelector('h2').textContent = `${String(req.name).slice(0, 20)} wants to join`;
      m.querySelector('h2').after(Object.assign(document.createElement('p'), { textContent: req.emoji, style: 'text-align:center;font-size:15px;letter-spacing:3px;opacity:.7;margin:0' }));
      if (ui.FAST) setTimeout(() => m.querySelector('.btn:not(.ghost)')?.click(), 50);
    });
    room.on('joined', () => { status('Joined!'); });
    room.on('message', (from, m) => {
      const id = 's' + from;
      if (m?.t === 'hello') { mp.players.set(id, { id, name: dedupe(m.name), look: m.look }); lobbyBroadcast(); newInvite(); sfx.good(); }
      else hostMessage(id, m);
    });
    room.on('lost', seat => { const id = 's' + seat; if (mp.host) mp.host.dropToAI(id); else { mp.players.delete(id); lobbyBroadcast(); render(); } });
    room.on('reveal', (from, key, secret, ok) => { const id = 's' + from; mp.verified[id] = ok; mp.host?.onReveal(id, secret, ok); });
    mp.verified = {};
    render(); status('Getting a code ready…');
    await newInvite();
  }
  const dedupe = name => { const names = [...mp.players.values()].map(p => p.name); let n = name, k = 2; while (names.includes(n)) n = `${name} ${k++}`; return n; };
  function lobbyBroadcast() { mp.room.broadcast({ t: 'lobby', mode: mp.mode, players: [...mp.players.values()] }); }

  function hostMessage(id, m) {
    if (!m) return;
    if (m.t === 'act') mp.host?.onAction(id, m.a);
    else if (m.t === 'ready') mp.host?.onReady(id);
    else if (m.t === 'emote') { ui.showEmote(id, m.key); aiReplies(m.key); }
  }

  /** Build the seats and start a match on this (host) phone. */
  function hostStart() {
    const seats = [...mp.players.values()].map(p => ({ id: p.id, name: p.name, look: p.look, kind: p.id === mp.me ? 'local' : 'remote' }));
    if (mp.aiFill) {
      const pool = [...AI_POOL].sort(() => Math.random() - .5);
      let k = 0;
      while (seats.length < MAX_SEATS) { const [name, personality] = pool[k++]; seats.push({ id: 'ai' + k, name, look: LOOKS[name], kind: 'ai', personality }); }
    }
    if (seats.length < 2) return ui.toast('Invite a phone or turn on AI regulars');
    stopScan(); mp.carry?.stop(); mp.invite?.cancel?.();
    startMatch(seats);
  }

  function startMatch(seats) {
    const room = mp.room;
    mp.seats = seats;
    mp.queue = Promise.resolve();
    const io = {
      broadcast: m => { room?.broadcast(m); view(m); },
      sendTo: (id, m) => { if (id === mp.me) view(m); else room?.send(+id.slice(1), m); }
    };
    mp.host = new MatchHost({ mode: mp.mode, seats, io, timing: ui.FAST ? { think: [80, 160], ready: 4000, reveal: 6000 } : {} });
    mp.api = {
      act: a => mp.host.onAction(mp.me, a),
      ready: () => mp.host.onReady(mp.me),
      commit: (round, faces) => room?.commit('r' + round, faces),
      reveal: (round, faces) => { try { room?.reveal('r' + round); } catch {} mp.host.onReveal(mp.me, faces, true); },
      emote: key => { room?.broadcast({ t: 'emote', by: mp.me, key }); aiReplies(key); }
    };
    mp.host.start();
  }

  /** Only the host makes the AI regulars answer emotes, so every phone sees the same replies. */
  function aiReplies(key) {
    if (!mp?.host) return;
    const REPLIES = { cautious: ['hmm', 'shock', 'eyes'], bluffer: ['smirk', 'roll', 'lol'], statistician: ['hmm', 'roll', 'eyes'], copycat: null };
    mp.seats.filter(s => s.kind === 'ai').forEach((s, i) => {
      if (Math.random() > 0.45) return;
      const pool = REPLIES[s.personality];
      const reply = pool ? pool[Math.floor(Math.random() * pool.length)] : key;
      setTimeout(() => { mp?.room?.broadcast({ t: 'emote', by: s.id, key: reply }); ui.showEmote(s.id, reply); }, 700 + i * 450 + Math.random() * 400);
    });
  }

  /* ------------------------------------------------------------ guest lobby */

  async function joinLobby(invite) {
    const room = PfLink.guest({ game: GAME, build: BUILD, name: myName(), transport: TRANSPORT });
    mp = { room, hostSide: false, verified: {}, queue: Promise.resolve() };
    ui.showScreen(`
      <h2 style="margin:0;font:400 44px var(--head);text-align:center">Join a table</h2>
      <div class="card" id="j-scan"><p>Scan the QR code on the host’s phone.</p>
        <video playsinline muted style="width:100%;border-radius:12px;background:#000;aspect-ratio:1;object-fit:cover"></video>
        <button class="link" id="j-paste-t">Paste a code instead</button>
        <div id="j-paste" hidden><textarea id="j-paste-text" placeholder="Paste the host’s code" style="width:100%;min-height:70px;border-radius:10px;background:#120a06;color:var(--ink);border:1px solid var(--line);padding:8px"></textarea><button class="btn small" id="j-paste-go" style="width:100%;margin-top:6px">Connect</button></div></div>
      <div class="card" id="j-reply" hidden><p>Hold this up to the host’s screen, so its camera can see it.</p>
        <div style="background:#fff;border-radius:12px;padding:8px"><canvas id="j-qr" style="width:100%;image-rendering:pixelated"></canvas></div>
        <button class="btn small ghost" id="j-copy">Copy code</button></div>
      <div class="card" id="j-check" hidden><p>Waiting for the host to let you in…</p><div id="j-emoji" style="font-size:15px;text-align:center;letter-spacing:3px;opacity:.7"></div></div>
      <p class="msg" id="j-status"></p>
      <button class="link" id="j-back">Back</button>`);
    const status = (t, err) => { $('#j-status').textContent = t || ''; $('#j-status').classList.toggle('err', !!err); };
    on('#j-back', menu);
    on('#j-paste-t', () => { $('#j-paste').hidden = !$('#j-paste').hidden; });
    let late = 0;
    const got = async code => {
      stopScan(); status('Preparing your reply…');
      try {
        const codes = await room.answer(code);
        mp.reply = codes;
        $('#j-scan').hidden = true;
        drawQr($('#j-qr'), codes.qr); on('#j-copy', () => copy(codes.text));
        // Send the reply over the internet. If that doesn't connect the phones quickly, show it for the host to scan.
        const byHand = () => { clearTimeout(late); if (mp?.room === room && room.seat === null && $('#j-check')?.hidden) { $('#j-reply').hidden = false; status(''); } };
        if (TRANSPORT !== 'rtc') byHand();
        else { status('Connecting…'); late = setTimeout(byHand, 6000); mp.unsend = Carry.send(code, codes.text, byHand); }
        return true;
      } catch (e) { status(e.message || 'That code didn’t work.', true); }
    };
    on('#j-paste-go', () => got($('#j-paste-text').value));
    room.on('paired', emoji => { clearTimeout(late); mp.unsend?.(); status(''); $('#j-reply').hidden = true; $('#j-check').hidden = false; $('#j-emoji').textContent = emoji; });
    room.on('rejected', reason => status({ version: 'This phone has a different version of Bluff Run. Reload it on both phones.', full: 'That table is full.', declined: 'The host didn’t let you in.' }[reason] || 'Could not join.', true));
    room.on('welcome', w => { mp.me = 's' + w.seat; room.send(room.hostSeat, { t: 'hello', name: myName(), look: me() }); guestWait(); });
    room.on('message', (from, m) => { if (m?.t === 'emote') { if (m.by !== mp.me) ui.showEmote(m.by, m.key); } else if (m?.t === 'lobby') guestWait(m); else view(m); });
    room.on('reveal', (from, key, secret, ok) => { mp.verified['s' + from] = ok; });
    room.on('closed', () => hostGone());
    room.on('host-changed', () => hostGone());
    mp.api = {
      act: a => room.send(room.hostSeat, { t: 'act', a }),
      ready: () => room.send(room.hostSeat, { t: 'ready' }),
      commit: (round, faces) => room.commit('r' + round, faces),
      reveal: round => { try { room.reveal('r' + round); } catch {} },
      emote: key => room.broadcast({ t: 'emote', by: mp.me, key })
    };
    if (invite && await got(invite)) return;
    try { const code = await startScan(document.querySelector('#j-scan video')); got(code); }
    catch { $('#j-paste').hidden = false; status('Camera not available. Paste the host’s code instead.', true); }
  }

  function guestWait(lobby) {
    if (mp.started) return;
    const list = lobby?.players || [];
    ui.showScreen(`<h2 style="margin:10px 0 0;font:400 44px var(--head);text-align:center">You’re in</h2>
      <div class="card"><span class="tagline">${lobby ? (lobby.mode === 'cards' ? 'Liar’s cards' : 'Liar’s dice') : 'Waiting for the host'}</span>
      <div class="kit">${list.map(p => `<span class="pill"><img src="${portrait(p.look, 64)}" width="28" height="28" style="border-radius:50%">${p.name}${p.id === mp.me ? ' (you)' : ''}</span>`).join('')}</div>
      <p>Waiting for the host to start…</p></div><button class="link" id="g-leave">Leave</button>`);
    on('#g-leave', menu);
  }

  function hostGone() {
    if (!mp || mp.hostSide || mp.finished) return;
    ui.modal('<h2>The host left</h2><p>This table has closed.</p>', [['Back', 'btn', c => { c(); menu(); }]]);
  }

  function leaveRoom() { stopScan(); if (mp?.host) mp.host.stop(); mp?.carry?.stop(); mp?.unsend?.(); mp?.invite?.cancel?.(); if (mp?.room && !mp.room.closed) mp.room.leave(); mp = null; }

  /* ------------------------------------------------------------ solo card table */

  function soloCards() {
    leaveRoom();
    mp = { room: null, me: 'you', hostSide: true, mode: 'cards', verified: {} };
    const pool = [...AI_POOL].sort(() => Math.random() - .5).slice(0, 3);
    startMatch([{ id: 'you', name: 'You', look: me(), kind: 'local' }, ...pool.map(([name, personality], i) => ({ id: 'ai' + i, name, look: LOOKS[name], kind: 'ai', personality }))]);
  }

  /* ------------------------------------------------------------ the view */

  function view(m) { if (!mp) return; mp.queue = mp.queue.then(() => handle(m)).catch(e => console.error('[bluff-run view]', e)); }

  const T = () => ui.table();
  const idx = id => T().players.findIndex(p => p.id === id);
  const nm = id => id === mp.me ? 'You' : (T().players.find(p => p.id === id)?.name || id);
  const vb = (id, you, they) => (id === mp.me ? you : they);
  const placeholders = (id, n) => Array.from({ length: n }, (_, k) => ({ id: `${id}-${k}-${Math.random().toString(36).slice(2, 6)}`, type: 'standard', face: 1 }));

  async function handle(m) {
    switch (m.t) {
      case 'start': return onStart(m);
      case 'round': return onRound(m);
      case 'turn': return onTurn(m);
      case 'bid': return onBid(m);
      case 'call': return onCall(m);
      case 'stared': return onStared(m);
      case 'result': return onResult(m);
      case 'deal': return onDeal(m);
      case 'hand': mp.hand = m.cards; if (mp.myTurn) cardPanel(); return;
      case 'played': return onPlayed(m);
      case 'called': return onCalled(m);
      case 'over': return onOver(m);
      case 'error': ui.toast(m.text); if (mp.turnInfo?.turn === mp.me && T().phase === 'bidding') { mp.myTurn = true; mp.mode === 'cards' ? cardPanel() : dicePanel(); } return;
      case 'note': ui.toast(m.text, 3000); return;
    }
  }

  function onStart(m) {
    mp.started = true; mp.mode = m.mode; mp.seats = m.seats;
    const order = m.seats, i = Math.max(0, order.findIndex(s => s.id === mp.me));
    const rot = [...order.slice(i), ...order.slice(0, i)];
    const t = new Table({ players: rot.map(s => ({ id: s.id, name: s.id === mp.me ? 'You' : s.name, human: s.id === mp.me, personality: s.personality || (s.ai ? 'statistician' : 'player'), ai: s.ai, dice: [] })), rules: { wild: true }, R: rng(1) });
    Object.assign(t, { phase: 'wait', turn: 0, bid: null, bids: [], frozen: false, known: new Map(), rf: {}, round: 0, cards: m.mode === 'cards' });
    ui.resetDiceHud();
    document.body.classList.remove('full');
    ui.setTable(t, { multi: true });
    mp.looks = Object.fromEntries(m.seats.map(s => [s.id, s.look]));
    scene.setup(t, { looks: mp.looks });
    scene.cardMode(m.mode === 'cards');
    ui.hideScreen(); scene.resize(); scene.setView('seat', 0);
    ui.buildTags(); hud();
    ui.panel(`<div class="center"><p style="font:400 30px var(--head)">${m.mode === 'cards' ? 'Liar’s cards' : 'Liar’s dice'}</p><p style="color:var(--soft)">${m.seats.length} at the table</p></div>`);
  }

  function hud() {
    const t = T(), mine = t.players.find(p => p.id === mp.me);
    $('#hud').innerHTML = `<span class="me" style="background-image:url(${portrait(me(), 96)})"></span>
      <span class="pill">${mp.mode === 'cards' ? '🃏 Cards' : '🎲 Dice'} · round ${t.round || 1}</span>
      ${mp.mode === 'cards' && mp.tableRank ? `<span class="pill gold">${RANK_WORD[mp.tableRank]}</span>` : ''}
      ${mp.mode === 'cards' && mine ? `<span class="pill red">🌶️ ${mine.shots ?? 6}</span>` : ''}
      ${mp.mode === 'dice' && mine && t.round ? ui.diceHud(mine.dice.length) : ''}
      <button class="pill" id="mp-quit" style="margin-left:auto">☰ Leave</button>`;
    on('#mp-quit', () => ui.modal('<h2>Leave the table?</h2>', [['Stay', 'btn ghost', c => c()], ['Settings', 'btn ghost', c => { c(); ui.settings(); }], ['Leave', 'btn red', c => { c(); quit(); }]]));
  }
  function quit() { leaveRoom(); scene.flush(); ui.tally(null); ui.setTension(0); ui.setTable(null); ui.title(); }

  /* ---- dice ---- */

  async function onRound(m) {
    const t = T();
    t.round = m.round; t.phase = 'bidding'; t.bid = null; t.bids = []; t.frozen = false;
    for (const p of t.players) { p.out = m.out.includes(p.id); p.dice = p.out ? [] : placeholders(p.id, m.counts[p.id]); }
    $('#tags').classList.remove('revealing'); ui.clearBubbles(); ui.tally(null); mp.read = mp.lastTic = null; scene.setView('seat');
    const mine = t.players.find(p => p.id === mp.me);
    if (mine && !mine.out) {
      // Roll our own dice on this phone and commit to them before anyone bids.
      mp.myFaces = mine.dice.map(() => 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 6));
      mine.dice.forEach((d, i) => { d.face = mp.myFaces[i]; });
      mp.api.commit(m.round, mp.myFaces);
    } else mp.myFaces = null;
    ui.updateTags(); hud();
    ui.panel('<div class="center"><p>Rolling…</p></div>');
    sfx.rattle();
    await scene.roll(t);
    sfx.thud();
  }

  function onTurn(m) {
    const t = T();
    t.turn = Math.max(0, idx(m.turn));
    if (mp.mode === 'dice') { t.bid = m.bid ? { ...m.bid } : null; }
    mp.turnInfo = m; if (m.turn === mp.me) mp.read = mp.lastTic && !mp.read ? mp.lastTic : mp.read;
    mp.myTurn = m.turn === mp.me;
    for (const p of t.players) { const c = scene.character(p.id); if (c) c.thinking = p.id === m.turn; }
    ui.updateTags();
    if (mp.mode === 'cards') return cardPanel();
    if (mp.myTurn) { mp.pick = t.bid ? { ...m.min } : openingPick(t, mp.me); mp.pick.touched = false; dicePanel(); }
    else ui.panel(`${bidLine()}<div class="center"><p style="color:var(--soft)">${nm(m.turn)} ${vb(m.turn, 'are', 'is')} thinking…</p></div>`);
  }

  /** A regular's habit after a bid or a play: shown on them, and in words. */
  function showTic(id, tic) {
    for (const [k, el] of ui.claims()) el.classList.toggle('old', k !== id);
    ui.ticLine(id, tic); mp.read = null;
    mp.lastTic = tic ? { cls: '', txt: `${nm(id)} ${TICS[tic].text}.` } : null;
    if (id !== mp.me) ui.speak(id, 'calm', 3);
  }
  const nerveHtml = () => (mp.read ? `<div class="msg read ${mp.read.cls}">${mp.read.txt}</div>` : '') + (mp.turnInfo?.canStare ? `<div class="nerve"><button id="stare">👁 Stare down <i>${mp.turnInfo.stares}</i></button></div>` : '');
  const bindNerve = () => on('#stare', () => { if (!mp.myTurn || !mp.turnInfo.canStare) return; mp.turnInfo.canStare = false; $('#panel').classList.add('wait'); mp.api.act({ k: 'stare' }); setTimeout(() => $('#panel').classList.remove('wait'), 4000); });
  async function onStared(m) {
    const ch = scene.character(m.on);
    sfx.heart(); ui.buzz([20, 180, 20]);
    scene.closeUp(m.on); await ui.pause(500); sfx.heart();
    ch?.stared(scene, m.cracked); ui.speak(m.on, m.cracked ? 'worried' : 'smug', m.cracked ? 4 : 2);
    await ui.pause(1250);
    scene.setView('seat'); $('#panel').classList.remove('wait');
    mp.read = { cls: m.cracked ? 'crack' : 'hold', txt: m.cracked ? `${nm(m.on)} can’t meet your eye.` : `${nm(m.on)} stares right back.` };
    if (mp.turnInfo) { mp.turnInfo.stares = m.left; mp.turnInfo.canStare = false; }
    if (mp.myTurn) mp.mode === 'cards' ? cardPanel() : dicePanel();
  }

  function bidLine() {
    const b = T().bid;
    if (!b) return `<div class="bidline">No bid yet</div>`;
    return `<div class="bidline">${vb(b.by, 'You bid', nm(b.by) + ' bids')} <b>${b.count} ×</b> ${ui.faceSvg(b.face, 28)}</div>`;
  }

  /** Send one action, then swap the buttons out at once so a double tap can't send it twice. */
  function act(a, waiting = '…') {
    if (!mp.myTurn) return;
    mp.myTurn = false;
    mp.api.act(a);
    if (mp.mode === 'cards') cardPanel();
    else { scene.markMine(T(), null); ui.panel(`${bidLine()}<div class="center"><p style="color:var(--soft)">${waiting}</p></div>`); }
  }

  function dicePanel() {
    if (!mp.myTurn) return;
    const t = T(), pick = mp.pick, err = t.checkBid(pick.count, pick.face), b = t.bid;
    const focus = b && !pick.touched ? b.face : pick.face;
    const lit = countingDice(t, t.human, focus), q = quickRaises(t);
    scene.markMine(t, focus);
    ui.panel(`${bidLine()}
      ${hintHtml(t, mp.me, focus, { bid: b && focus === b.face ? b : null, faceSvg: ui.faceSvg, odds: ui.hintsOn() })}
      <div class="mydice">${t.human.dice.map((d, i) => `<button class="${lit[i] ? 'lit' : ''}" tabindex="-1">${ui.dieSvg(d, 40)}</button>`).join('')}</div>
      <div class="picker"><div class="count"><button id="minus">−</button><span class="n">${pick.count}</span><button id="plus">+</button></div>
      <div class="faces">${t.faces().map(f => `<button data-f="${f}" class="${f === pick.face ? 'sel' : ''}">${ui.faceSvg(f, 30)}</button>`).join('')}</div></div>
      ${b ? `<div class="quick"><button id="q-more" ${q.more ? '' : 'disabled'}>+1 count${q.more ? ` · ${q.more.count}×${ui.faceSvg(q.more.face, 16)}` : ''}</button><button id="q-higher" ${q.higher ? '' : 'disabled'}>Same count, higher face${q.higher ? ` · ${q.higher.count}×${ui.faceSvg(q.higher.face, 16)}` : ''}</button></div>` : ''}
      <div class="msg ${err ? 'err' : 'tipmsg'}">${err || (b ? 'Think there are fewer? Call LIAR. Otherwise, bid higher.' : 'You open: guess how many of one face are under all the cups.')}</div>
      ${nerveHtml()}
      <div class="actions"><button class="btn" id="bid" ${err ? 'disabled' : ''}>Bid ${pick.count} × ${pick.face}</button>
      <button class="btn red" id="liar" ${b ? '' : 'disabled'}>LIAR</button><button class="btn felt" id="spot" ${b ? '' : 'disabled'}>SPOT ON</button></div>`);
    const set = (p, touched = true) => { mp.pick = { ...p, touched }; dicePanel(); };
    on('#minus', () => set({ ...pick, count: Math.max(1, pick.count - 1) }, pick.touched));
    on('#plus', () => set({ ...pick, count: Math.min(t.totalDice() * 2, pick.count + 1) }, pick.touched));
    for (const el of document.querySelectorAll('[data-f]')) on(el, () => set({ ...pick, face: +el.dataset.f }));
    on('#q-more', () => q.more && set(q.more));
    on('#q-higher', () => q.higher && set(q.higher));
    bindNerve();
    on('#bid', () => act({ k: 'bid', count: pick.count, face: pick.face }));
    on('#liar', () => act({ k: 'liar' }, 'Calling…'));
    on('#spot', () => act({ k: 'spot' }, 'Calling…'));
  }

  async function onBid(m) {
    const t = T();
    t.bid = { count: m.count, face: m.face, by: m.by };
    t.bids.push({ ...t.bid });
    sfx.bid();
    ui.bubble(m.by, `${m.count} × ${ui.faceSvg(m.face, 22)}`);
    if (m.by !== mp.me) { const c = scene.character(m.by); c?.tapBid(scene).then(() => m.tic && c.tic(scene, m.tic)); }
    showTic(m.by, m.tic);
    ui.setTension(m.count > t.totalDice() * 0.42 ? 1 : 0);
    ui.updateTags();
  }

  async function onCall(m) {
    mp.myTurn = false; T().phase = 'reveal'; scene.markMine(T(), null); ui.updateTags();
    ui.clearBubbles();
    ui.stamp(m.kind); sfx.liar();
    if (m.by !== mp.me) { ui.bubble(m.by, m.kind === 'liar' ? 'LIAR!' : 'SPOT ON!', m.kind); scene.character(m.by)?.slam(scene); scene.closeUp(m.by); ui.speak(m.by, 'angry', 3); }
    else scene.shake(0.3);
    mp.read = mp.lastTic = null;
    ui.panel(`${bidLine()}<div class="center"><p>Everyone shows their dice…</p></div>`);
    const mine = T().players.find(p => p.id === mp.me);
    if (mine && !mine.out && mp.myFaces) mp.api.reveal(m.round, mp.myFaces);
    await ui.pause(700);
  }

  async function onResult(m) {
    const t = T(), r = m.res, face = r.bid.face;
    // Put the revealed faces on everyone's dice, then lift the cups.
    for (const p of t.players) {
      const f = m.dice[p.id]; if (!f) continue;
      p.dice = f.map((v, k) => ({ id: `${p.id}-r${t.round}-${k}`, type: 'standard', face: v }));
      const st = scene.seat(p.id); if (st) scene.buildDice(st, p.dice);
    }
    $('#tags').classList.add('revealing');
    await scene.setView('top');
    // Everyone's count, worked out on this phone from the revealed dice.
    const perPlayer = t.players.filter(p => m.dice[p.id]).map(p => ({ id: p.id, n: p.dice.reduce((n, d) => n + dieCount(d, p.dice, face, true), 0) }));
    ui.clearBubbles();
    await scene.reveal(t, { ...r, perPlayer }, (die, pid) => { const st = scene.seat(pid); return dieCount(die, st.meshes.map(x => x.userData.die), face, true); }, ui.tallyStep(r));
    const txt = revealText({ ...r, perPlayer }, { meId: mp.me, nameOf: id => nm(id), faceSvg: ui.faceSvg, wild: true });
    const lines = [txt.counts, txt.why + (r.losers.length ? ' 🌶️' : '')];
    if (r.eliminated === mp.me) lines.push(`<b style="color:var(--red)">You’re out of dice.</b> You can watch the rest of the game.`);
    else if (r.eliminated) lines.push(`${nm(r.eliminated)} is out!`);
    for (const id of m.cheats || []) lines.push(`⚠️ ${nm(id)}’s dice didn’t match ${vb(id, 'your', 'their')} sealed roll, so they counted for nothing.`);
    const checked = Object.keys(mp.verified || {}).length;
    const head = r.kind === 'liar' ? `${nm(r.caller)} ${vb(r.caller, 'were', 'was')} ${r.correct ? 'right' : 'wrong'}!` : (r.correct ? 'Spot on!' : 'Not spot on');
    const bad = r.losers.includes(mp.me);
    ui.panel(`<div class="result center"><h3 style="color:${bad ? 'var(--red)' : 'var(--teal)'}">${head}</h3>
      ${lines.map(l => `<p class="bidline small" style="min-height:0">${l}</p>`).join('')}
      ${mp.room ? `<p class="msg">🔒 ${checked ? 'Sealed rolls checked on this phone' : 'Rolls were sealed before bidding'}</p>` : ''}
      <button class="btn" id="ready" style="min-width:60%">Ready</button></div>`);
    for (const id of r.losers) {
      const c = scene.character(id);
      if (c) c.drink(scene); else ui.flash();
      const st = scene.seat(id); const d = st?.meshes.at(-1)?.userData.die; if (d) scene.loseDie(id, d);
    }
    if (bad) sfx.bad(); else sfx.good();
    for (const p of t.players) { const n = m.counts[p.id]; p.dice = placeholders(p.id, n); p.out = n === 0; }
    ui.updateTags(); hud();
    readyButton();
  }

  function readyButton() {
    let sent = false;
    const go = () => { if (sent) return; sent = true; mp.api.ready(); const b = $('#ready'); if (b) { b.disabled = true; b.textContent = 'Waiting for the others…'; } };
    on('#ready', go);
    if (ui.FAST) setTimeout(go, 300);
  }

  /* ---- cards ---- */

  async function onDeal(m) {
    const t = T();
    t.round = m.round; t.phase = 'bidding'; mp.tableRank = m.tableRank; mp.hand = []; mp.sel = new Set(); mp.myTurn = false;
    for (const p of t.players) { p.out = m.out.includes(p.id); p.shots = m.shots[p.id]; p.dice = placeholders(p.id, m.counts[p.id]); }
    $('#tags').classList.remove('revealing'); ui.clearBubbles(); mp.read = mp.lastTic = null; scene.setView('seat');
    scene.dealCards(m.counts, m.tableRank);
    sfx.rattle();
    ui.updateTags(); hud();
    ui.toast(`This round: ${RANK_WORD[m.tableRank]}`, 2200);
    await ui.pause(400);
  }

  const cardHtml = (c, sel) => `<button class="pcard ${sel ? 'sel' : ''} r${c.rank}" data-c="${c.id}"><b>${c.rank === 'J' ? '★' : c.rank}</b><small>${RANK_NAME[c.rank]}</small></button>`;

  function cardPanel() {
    const t = T(), info = mp.turnInfo || {};
    const last = info.last ? `${vb(info.last.by, 'You', nm(info.last.by))} played <b>${info.last.n}</b> card${info.last.n > 1 ? 's' : ''} as ${RANK_WORD[mp.tableRank]?.toLowerCase()}` : 'No cards played yet';
    const mine = t.players.find(p => p.id === mp.me);
    const hand = (mp.hand || []).map(c => cardHtml(c, mp.sel?.has(c.id))).join('') || '<span class="tagline">No cards left</span>';
    if (!mp.myTurn) {
      ui.panel(`<div class="bidline">${last}</div><div class="hand">${hand}</div>
        <div class="center"><p style="color:var(--soft)">${mine?.out ? 'You’re out. Watching…' : info.turn === mp.me ? '…' : `${nm(info.turn)} is thinking…`}</p></div>`);
      return;
    }
    const n = mp.sel.size;
    ui.panel(`<div class="bidline">${last}</div>
      <div class="msg">${info.mustCall ? 'Nobody else has cards: you have to call LIAR.' : `Play 1–${MAX_PLAY} cards face down as <b style="color:var(--brass)">${RANK_WORD[mp.tableRank]}</b>. Jokers are always true.`}</div>
      <div class="hand pick">${hand}</div>
      ${nerveHtml()}
      <div class="actions" style="grid-template-columns:1.4fr 1fr">
        <button class="btn" id="cplay" ${!info.canPlay || !n ? 'disabled' : ''}>Play ${n || ''} as ${RANK_WORD[mp.tableRank]?.toLowerCase()}</button>
        <button class="btn red" id="ccall" ${info.canCall ? '' : 'disabled'}>LIAR!</button></div>`);
    for (const b of document.querySelectorAll('.hand.pick .pcard')) on(b, () => {
      const id = +b.dataset.c;
      if (mp.sel.has(id)) mp.sel.delete(id); else if (mp.sel.size < MAX_PLAY) mp.sel.add(id);
      cardPanel();
    });
    bindNerve();
    on('#cplay', () => { const cards = [...mp.sel]; if (!cards.length) return; mp.sel = new Set(); act({ k: 'play', cards }); });
    on('#ccall', () => act({ k: 'call' }));
  }

  async function onPlayed(m) {
    const t = T();
    const p = t.players.find(q => q.id === m.by);
    if (p) p.dice = placeholders(p.id, m.left);
    sfx.bid();
    ui.bubble(m.by, `${m.n} × ${RANK_WORD[mp.tableRank]?.slice(0, -1)}`);
    const c = m.by !== mp.me && scene.character(m.by); if (c) c.tapBid(scene).then(() => m.tic && c.tic(scene, m.tic));
    showTic(m.by, m.tic);
    ui.updateTags();
    await scene.playCards(m.by, m.n);
  }

  async function onCalled(m) {
    const t = T();
    mp.myTurn = false; t.phase = 'reveal'; ui.updateTags();
    ui.clearBubbles();
    ui.stamp('liar'); sfx.liar();
    if (m.caller !== mp.me) { ui.bubble(m.caller, `LIAR, ${m.accused === mp.me ? 'you' : nm(m.accused)}!`, 'liar'); scene.character(m.caller)?.slam(scene); scene.closeUp(m.caller); ui.speak(m.caller, 'angry', 3); }
    else scene.shake(0.3);
    mp.read = mp.lastTic = null;
    await ui.pause(900);
    if (m.caller !== mp.me) scene.setView('seat');
    await scene.revealPlay(m.cards, m.tableRank, m.lie);
    const shooter = m.shooter;
    const lines = [
      `${vb(m.accused, 'Your', nm(m.accused) + '’s')} cards: ${m.cards.map(c => `<span class="mini r${c.rank}">${c.rank === 'J' ? '★' : c.rank}</span>`).join(' ')}`,
      m.lie ? `${vb(m.accused, 'You were', 'That was')} a lie! ${nm(shooter)} ${vb(shooter, 'take', 'takes')} a shot.` : `All true! ${nm(shooter)} ${vb(shooter, 'take', 'takes')} a shot for the wrong call.`
    ];
    ui.panel(`<div class="result center"><h3 style="color:${m.lie ? 'var(--red)' : 'var(--teal)'}">${m.lie ? 'Caught lying!' : 'Honest play!'}</h3>${lines.map(l => `<p class="bidline" style="min-height:0">${l}</p>`).join('')}
      <p id="shotline" class="bidline" style="min-height:0">🌶️ …</p><button class="btn" id="ready" style="min-width:60%" hidden>Ready</button></div>`);
    // The shot: a beat of suspense, then blank or ghost pepper.
    sfx.heart(); ui.buzz(shooter === mp.me ? [40, 160, 40] : 0); if (shooter !== mp.me) scene.closeUp(shooter);
    const c = scene.character(shooter);
    if (c) await c.drink(scene); else { await ui.pause(500); sfx.heart(); await ui.pause(700); }
    const ghost = m.shot === 'ghost';
    if (ghost) { if (c) c.slump(scene); else ui.flash(); sfx.bad(); }
    else if (!c) { ui.buzz(30); }
    if (!ghost) sfx.good();
    const p = t.players.find(q => q.id === shooter); if (p) { p.shots = m.shotsLeft; if (ghost) { p.out = true; p.dice = []; } }
    $('#shotline').innerHTML = ghost ? `<b style="color:var(--red)">GHOST PEPPER!</b> ${nm(shooter)} ${vb(shooter, 'are', 'is')} out.` : `Just hot sauce. ${nm(shooter)} ${vb(shooter, 'have', 'has')} ${m.shotsLeft} shot${m.shotsLeft === 1 ? '' : 's'} left, and one is a ghost pepper.`;
    ui.updateTags(); hud();
    if (!m.over) { $('#ready').hidden = false; readyButton(); }
  }

  /* ---- end ---- */

  async function onOver(m) {
    mp.finished = true; ui.setTension(0);
    await ui.pause(1600);
    if (!mp) return;
    const win = m.winner === mp.me;
    const rec = mp.room ? null : ui.finishCards(win);
    const look = mp.looks?.[m.winner] || DEFAULT_AVATAR;
    if (win) sfx.win(); else sfx.bad();
    ui.showScreen(`<div class="logo" style="font-size:72px;margin-top:20px">${win ? 'YOU<br><span>WIN</span>' : 'GAME<br><span>OVER</span>'}</div>
      <div class="card" style="align-items:center;text-align:center"><img src="${portrait(look, 160)}" width="120" height="120" style="border-radius:50%;border:3px solid var(--brass)">
      <h2>${win ? 'Last one standing' : `${nm(m.winner)} wins`}</h2>${rec ? `<p>${rec.streak > 1 ? `${rec.streak} card tables in a row. ` : ''}Won ${rec.won} of ${rec.played}, best streak ${rec.best}.</p>` : ''}</div>
      ${mp.hostSide ? `<button class="btn" id="again">Play again</button>` : '<p style="text-align:center;color:var(--soft)">Waiting for the host to start another game…</p>'}
      <button class="link" id="done">Leave the table</button>`);
    on('#again', () => { mp.finished = false; mp.queue = Promise.resolve(); startMatch(mp.seats.map(s => ({ ...s, kind: s.kind === 'ai' || s.gone ? 'ai' : s.kind }))); });
    on('#done', quit);
  }

  // Set when a camera app opened the game from an invite code.
  const invited = PfLink.openedInvite();

  return { menu, soloCards, invited, accept: () => joinLobby(invited), get mp() { return mp; }, quit, sendEmote: key => mp?.api?.emote(key), active: () => !!mp?.started };
}
