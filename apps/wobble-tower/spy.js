// The saboteur's side of the screen: whose go it is, six buttons, and then the throw, tap or puff itself. A trick can be
// got ready at any time, so the four seconds are for doing it.
import { RULES, SABOTAGE, TRICKS } from './rules.js';
import { trickIcon } from './look.js';
const $ = id => document.getElementById(id), DO = { pigeon: 'Tap where it should land', gust: 'Hold the button, or blow', smoke: 'Flick it at the tower', grease: 'Tap the thing they’re holding', swap: 'It’s on its way', shoe: 'Flick it at the tower' };

export class Spy {
  // on: { strike(message), pass(), face(player index) → picture, held() → [x, y] or null, mic: saved choice, micOn() }
  constructor(canvas, stage, on) {
    this.stage = stage; this.on = on; this.trick = ''; this.open = false; this.blow = 0; this.holding = false; this.drag = null; this.key = '';
    $('spyTricks').replaceChildren(...TRICKS.map(k => { const d = SABOTAGE[k], b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.innerHTML = `<img src="${trickIcon(k)}" alt=""><b>${d.name.split(' ')[0]}</b><span class="cost">${'<i></i>'.repeat(d.cost)}</span>`; b.setAttribute('aria-label', `${d.name}. ${d.what}. Costs ${d.cost}`); b.onclick = () => this.arm(this.trick === k ? '' : k); return b; }));
    $('spyPass').onclick = () => { this.done(); on.pass(); };
    const b = $('blow'); b.onpointerdown = e => { this.holding = true; try { b.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ } }; b.onpointerup = b.onpointercancel = () => { this.holding = false; };
    b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') this.holding = true; }; b.onkeyup = b.onblur = () => { this.holding = false; };
    $('mic').onclick = () => { on.micOn(); this.listen(); };
    canvas.addEventListener('pointerdown', e => { if (this.flicks()) this.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, L: [[performance.now(), e.clientX, e.clientY]] }; });
    canvas.addEventListener('pointermove', e => { const d = this.drag; if (d?.id !== e.pointerId) return; d.x = e.clientX; d.y = e.clientY; d.L.push([performance.now(), d.x, d.y]); if (d.L.length > 6) d.L.shift(); });
    canvas.addEventListener('pointerup', e => { const d = this.drag; if (d?.id !== e.pointerId) return; this.drag = null; const at = this.aim(d); if (d.y0 - at[1] > 40) this.fire(at); }); canvas.addEventListener('pointercancel', () => { this.drag = null; });
  }
  flicks() { return this.trick === 'shoe' || this.trick === 'smoke'; }
  // Where a flick would take it: on from the finger, by how fast it was going.
  aim(d) { const [t, x, y] = d.L[0], dt = Math.max(16, performance.now() - t); return [d.x + (d.x - x) / dt * 170, d.y + (d.y - y) / dt * 170]; }
  arm(k) { this.trick = k; this.blow = 0; this.drag = null; this.hush(); if (k === 'swap' && this.open) return this.fire(); if (k === 'gust' && this.on.mic()) this.listen(); this.key = ''; }
  tap(x, y) { if (this.trick === 'pigeon') this.fire([x, y]); else if (this.trick === 'grease') { const h = this.on.held(); if (h && Math.hypot(h[0] - x, h[1] - y) < 110) this.fire(); } }
  fire(at) { if (!this.open || !this.trick) return; const [x, y] = at ? this.stage.toWorld(...at) : [0, 0], k = this.trick; this.done(); this.on.strike({ k: 'strike', kind: k, x: Math.max(-2.6, Math.min(2.6, x)) || 0.01, y: k === 'shoe' ? Math.max(0.6, y) : 0 }); }
  done() { this.trick = ''; this.open = false; this.blow = 0; this.drag = null; this.sent = true; this.hush(); }
  reset() { this.done(); this.sent = false; this.key = ''; }

  // ---- blowing into the microphone: only listened to while a gust is being got ready ----
  async listen() {
    if (this.mic || !navigator.mediaDevices?.getUserMedia) return; const job = this.mic = {}; try {
      job.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (this.mic !== job) return job.stream.getTracks().forEach(t => t.stop());
      const A = job.ctx = new (window.AudioContext || window.webkitAudioContext)(), n = job.node = A.createAnalyser(); n.fftSize = 1024; A.createMediaStreamSource(job.stream).connect(n); job.data = new Float32Array(1024); this.key = '';
    } catch { if (this.mic === job) this.mic = null; }
  }
  hush() { const m = this.mic; this.mic = null; m?.stream?.getTracks().forEach(t => t.stop()); m?.ctx?.close().catch(() => {}); }
  loud() { const m = this.mic; if (!m?.node) return 0; m.node.getFloatTimeDomainData(m.data); return Math.sqrt(m.data.reduce((s, v) => s + v * v, 0) / m.data.length); }

  // Once a frame, while somebody else is placing something.
  frame(dt, M, me) {
    const S = M.S, open = M.striker === me, wait = S.order.indexOf(me) > S.at || S.at < 0 && S.order.includes(me); if (open && !this.was) { this.sent = false; navigator.vibrate?.(40); this.key = ''; } this.was = open; this.open = open && !this.sent; if (this.open && this.trick === 'swap') this.fire();
    if (this.trick && !M.can(me, this.trick)) this.arm(''); const gust = this.trick === 'gust'; if (gust) { this.blow = Math.max(0, this.blow + dt * (this.holding || this.loud() > 0.09 ? 1.5 : -0.8)); $('blow').style.setProperty('--u', Math.min(1, this.blow)); if (this.blow >= 1) { if (this.open) this.fire(); else this.blow = 1; } }
    $('spyBar').style.transform = `scaleX(${this.open ? Math.max(0, (S.shuts - S.t) / (RULES.window * 60)) : 0})`;
    const gun = $('gun'), show = this.flicks(); if (gun.hidden === show) gun.hidden = !show; if (show) { if (gun.dataset.k !== this.trick) { gun.dataset.k = this.trick; gun.src = trickIcon(this.trick); } const d = this.drag; gun.style.transform = d ? `translate(${d.x - this.stage.w / 2}px, ${d.y - $('spy').offsetTop + 56}px) rotate(${(d.x - d.x0) / 4}deg)` : ''; } const cross = $('cross'), aimed = show && this.drag && this.drag.y0 - this.drag.y > 10; if (cross.hidden === !!aimed) cross.hidden = !aimed; if (aimed) { const [x, y] = this.aim(this.drag); cross.style.transform = `translate(${x}px, ${y}px)`; }
    const key = [this.open, wait, this.trick, this.sent, S.order, S.at, S.players[me].tokens, M.T.items.length > 0, !!this.mic?.node].join(); if (key === this.key) return; this.key = key;
    const broke = !TRICKS.some(k => M.can(me, k)); $('spyBig').textContent = this.open ? this.trick ? DO[this.trick] : 'Your go! Pick one' : wait ? this.trick ? 'Ready. Wait for your go' : 'Get something ready' : broke && !this.sent ? 'You can’t afford anything' : `${S.players[S.who].name} is stacking`;
    $('spy').classList.toggle('now', this.open); $('spyPass').hidden = !this.open; $('spyOrder').hidden = this.open; $('puff').hidden = !gust; $('mic').hidden = !!this.mic?.node || !navigator.mediaDevices; $('spyBig').classList.toggle('listening', !!this.mic?.node);
    $('spyTricks').hidden = !(this.open || wait); $('spyBar').parentNode.hidden = !this.open;
    for (const b of $('spyTricks').children) { const k = b.dataset.k; b.disabled = !(this.open || wait) || !M.can(me, k); b.setAttribute('aria-pressed', this.trick === k); }
    $('spyOrder').replaceChildren(...S.order.map((i, n) => { const e = document.createElement('img'); e.src = this.on.face(i); e.alt = S.players[i].name; if (n === S.at) e.className = 'on'; else if (n < S.at) e.className = 'gone'; return e; }));
  }
}
