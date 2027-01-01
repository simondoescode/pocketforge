// Touch, controller, and keyboard with mouse, all turned into the same few numbers. Whichever was used last is in charge.
export class Input {
  constructor(el, opts) {
    this.el = el; this.o = opts; this.kind = 'mouse'; this.mx = this.my = 0; this.dx = this.dy = 0; this.keys = new Set();
    this.aim = this.fire = this.sprint = this.crouch = false; this.pressed = {}; this.stamp = 0; this.pad = null; this.locked = false; this.on = false;
    this.fingers = new Map(); this.stick = null; this.padFire = this.padAim = false;
    this.mouse(); this.touch(); this.gyro = false;
    addEventListener('blur', () => this.clear());
  }
  clear() { this.keys.clear(); this.fingers.clear(); this.stick = null; this.fire = this.aim = this.sprint = false; this.mx = this.my = this.dx = this.dy = 0; this.mouseFire = this.touchFire = this.mainFire = this.mouseAim = false; this.touchAim = false; this.drawStick(); }
  use(k) { if (this.kind !== k) { this.kind = k; this.onKind?.(k); } }
  tap(k, e) { this.pressed[k] = e ? e.timeStamp : performance.now(); }
  /** True once for each press. */
  took(k) { const v = this.pressed[k]; delete this.pressed[k]; return v; }

  mouse() {
    const lock = () => { try { const p = this.el.requestPointerLock({ unadjustedMovement: true }); p?.catch?.(() => { try { this.el.requestPointerLock()?.catch?.(() => {}); } catch (e) {} }); } catch (e) { try { this.el.requestPointerLock?.(); } catch (e2) {} } };
    this.lock = lock;
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === this.el; if (was && !this.locked) { this.clear(); this.onUnlock?.(); } });
    addEventListener('mousemove', e => { if (!this.locked) return; if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return; this.use('mouse'); this.dx += e.movementX * .0022; this.dy += e.movementY * .0022; });
    this.el.addEventListener('mousedown', e => {
      if (e.sourceCapabilities?.firesTouchEvents || performance.now() - (this.lastTouch || -1e9) < 900) return;
      this.use('mouse'); if (!this.on) return; if (!this.locked) { lock(); return; }
      if (e.button === 0) { this.mouseFire = true; this.tap('fire', e); } if (e.button === 2) { this.mouseAim = this.o.toggleAim ? !this.mouseAim : true; }
    });
    addEventListener('mouseup', e => { if (e.button === 0) this.mouseFire = false; if (e.button === 2 && !this.o.toggleAim) this.mouseAim = false; });
    this.el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => {
      if (e.target.matches?.('input[type=text],textarea')) return;
      if (this.on && (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow'))) e.preventDefault();
      if (e.repeat) return; this.keys.add(e.code); if (/^(Key|Space|Shift)/.test(e.code)) this.use('mouse');
      const k = { Space: 'jump', KeyR: 'reload', KeyC: 'crouch', KeyB: 'fit', KeyG: 'gun', KeyF: 'streak', KeyE: 'use', KeyT: 'tune', KeyV: 'melee', KeyQ: 'gun' }[e.code]; if (k && !e.ctrlKey && !e.metaKey) this.tap(k, e);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
  }

  touch() {
    const zone = this.el, now = t => { this.lastTouch = performance.now(); this.use('touch'); };
    const start = (e, role, main) => {
      if (e.pointerType === 'mouse') return; now(); e.preventDefault?.();
      const f = { role, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, t: e.timeStamp };
      this.fingers.set(e.pointerId, f); try { e.target.setPointerCapture(e.pointerId); } catch (x) {}
      if (role === 'move') { this.stick = f; this.drawStick(); }
      if (role === 'fire') { f.main = main; this.touchFire = true; if (main) this.mainFire = true; this.mainTap = !!main; this.tap('fire', e); }
    };
    zone.addEventListener('pointerdown', e => { if (!this.on) return; start(e, !this.o.fixStick && e.clientX < innerWidth * .42 && !this.stick ? 'move' : 'look'); });
    // A stick that stays put is measured from its own middle, wherever the thumb lands on it.
    const base = document.getElementById('stickBase'); base.addEventListener('pointerdown', e => { if (!this.on || e.pointerType === 'mouse' || this.stick) return; e.stopPropagation(); start(e, 'move'); const r = base.getBoundingClientRect(); this.stick.ox = r.x + r.width / 2; this.stick.oy = r.y + r.height / 2; this.stick.fixed = true; this.drawStick(); });
    for (const b of document.querySelectorAll('[data-act]')) {
      const act = b.dataset.act;
      b.addEventListener('pointerdown', e => {
        if (!this.on) return;
        if (e.pointerType === 'mouse') { this.tap(act, e); return; }
        e.stopPropagation(); const fires = act === 'fire' || act === 'fire2'; start(e, fires ? 'fire' : 'look', act === 'fire'); b.classList.add('down');
        if (act === 'aim') { if (this.o.toggleAim) this.touchAim = !this.touchAim; else this.touchAim = true; } else if (!fires) this.tap(act, e);
      });
      const up = e => { b.classList.remove('down'); if (act === 'aim' && !this.o.toggleAim) this.touchAim = false; end(e); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
    const end = e => { const f = this.fingers.get(e.pointerId); if (!f) return; this.fingers.delete(e.pointerId); if (f === this.stick) { this.stick = null; this.drawStick(); } if (f.role === 'fire') { const l = [...this.fingers.values()].filter(q => q.role === 'fire'); this.touchFire = !!l.length; this.mainFire = l.some(q => q.main); } };
    addEventListener('pointermove', e => {
      const f = this.fingers.get(e.pointerId); if (!f) return; this.lastTouch = performance.now();
      if (f.role === 'move') {
        f.x = e.clientX; f.y = e.clientY; const R = this.radius(), dx = f.x - f.ox, dy = f.y - f.oy, l = Math.hypot(dx, dy);
        // The stick follows a thumb that strays too far.
        if (l > R * 1.7 && !f.fixed) { f.ox += dx * (1 - R * 1.7 / l); f.oy += dy * (1 - R * 1.7 / l); }
        this.drawStick(); return;
      }
      const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
      // Slow drags are fine and flicks go far. Judged by speed, not by step, because screens report touches at different rates.
      const ms = Math.max(4, Math.min(50, e.timeStamp - f.t)); f.t = e.timeStamp; f.s = (f.s || 0) * .5 + Math.hypot(dx, dy) / ms * .5; const k = .0044 * (.85 + 1.75 * Math.min(1, Math.max(0, f.s - .12) / 1.3)) * (this.o.look || 1); this.dx += dx * k; this.dy += dy * k * .72;
    });
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    this.el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }
  radius() { return Math.min(62, innerHeight * .15); }
  drawStick() {
    const s = document.getElementById('stick'); if (!s) return; const f = this.stick; s.hidden = !f; if (!f) return;
    const R = this.radius(), dx = f.x - f.ox, dy = f.y - f.oy, l = Math.hypot(dx, dy) || 1, k = Math.min(1, R / l);
    s.style.transform = `translate(${f.ox}px,${f.oy}px)`; s.style.setProperty('--r', R + 'px'); s.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.classList.toggle('run', l > R * 1.15 && dy < -Math.abs(dx) * .6);
  }
  async askGyro() {
    try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { if (await DeviceMotionEvent.requestPermission() !== 'granted') return false; } } catch (e) { return false; }
    if (this.gyroOn) return true; this.gyroOn = true;
    addEventListener('devicemotion', e => {
      const r = e.rotationRate; if (!this.gyro || (this.gyro < 2 && !this.aiming) || !r) return;
      const a = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180, dt = Math.min(.05, (e.interval > 1 ? e.interval / 1000 : e.interval) || .016), g = Math.PI / 180 * dt * 1.1;
      const x = r.alpha || 0, y = r.beta || 0; // turning about the phone's two flat axes
      this.dx -= (y * Math.cos(a) + x * Math.sin(a)) * g; this.dy -= (x * Math.cos(a) - y * Math.sin(a)) * g;
    });
    return true;
  }

  /** Called once a frame, before anything reads the numbers. */
  poll(dt) {
    let mx = 0, my = 0, fire = this.mouseFire || this.touchFire, aim = this.mouseAim || this.touchAim, sprint = false; const K = this.keys;
    if (K.has('KeyW') || K.has('ArrowUp')) my += 1; if (K.has('KeyS') || K.has('ArrowDown')) my -= 1; if (K.has('KeyD') || K.has('ArrowRight')) mx += 1; if (K.has('KeyA') || K.has('ArrowLeft')) mx -= 1;
    if (K.has('ShiftLeft') || K.has('ShiftRight')) sprint = true;
    if (this.stick) { const f = this.stick, R = this.radius(), l = Math.hypot(f.x - f.ox, f.y - f.oy), k = Math.min(1, Math.max(0, l / R - .12) / .88) / (l || 1); mx = (f.x - f.ox) * k; my = -(f.y - f.oy) * k; if (l > R * 1.15 && my > .6 * Math.hypot(mx, my)) sprint = true; }
    const pads = navigator.getGamepads?.() || [], p = [...pads].find(q => q && q.connected && q.mapping === 'standard') || [...pads].find(q => q && q.connected);
    if (p) {
      const dead = this.o.dead, curve = (x, y) => { const l = Math.hypot(x, y); if (l < dead) return [0, 0]; const k = Math.min(1, (l - dead) / (.96 - dead)); return [x / l * k, y / l * k]; };
      const [lx, ly] = curve(p.axes[0], p.axes[1]), [rx, ry] = curve(p.axes[2] || 0, p.axes[3] || 0), b = i => (p.buttons[i]?.value || 0) > .12, was = this.was || [];
      if (lx || ly || rx || ry || p.buttons.some(q => q.pressed)) this.use('pad');
      if (this.kind === 'pad') {
        if (lx || ly) { mx = lx; my = -ly; }
        // Gentle near the middle for fine aim, and a push past full tilt speeds up a turn.
        const l = Math.hypot(rx, ry), g = l * l * .75 + l * .25; this.turn = l > .97 ? Math.min(1, (this.turn || 0) + dt * 3) : 0; const v = (3.1 + this.turn * 1.6) * dt * (l ? g / l : 0); this.dx += rx * v; this.dy += ry * v * .72;
        if (b(7)) { fire = true; if (!was[7]) this.tap('fire'); } if (b(6)) aim = true;
        if (p.buttons[10]?.pressed) this.padRun = true; if (my < .4) this.padRun = false; if (this.padRun) sprint = true;
        const edge = (i, k) => { if (p.buttons[i]?.pressed && !was[i]) this.tap(k); }; edge(0, 'jump'); edge(1, 'crouch'); edge(2, 'reload'); edge(12, 'gun'); edge(3, 'gun'); edge(11, 'melee'); edge(13, 'use'); edge(15, 'streak'); edge(5, 'streak'); edge(9, 'menu');
      } else if (p.buttons[9]?.pressed && !was[9]) this.tap('menu');
      this.was = p.buttons.map((q, i) => (i === 6 || i === 7) ? q.value > .12 : q.pressed); this.padObj = p;
    }
    this.mx = mx; this.my = my; const l = Math.hypot(mx, my); if (l > 1) { this.mx /= l; this.my /= l; }
    this.fire = fire; this.aim = aim; this.sprint = sprint;
  }
  rumble(weak, strong, ms, big) {
    if (this.kind === 'pad') try { this.padObj?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, weakMagnitude: weak, strongMagnitude: strong })?.catch?.(() => {}); } catch (e) {}
    else if (this.kind === 'touch' && this.o.buzz) navigator.vibrate?.(Math.min(ms, big ? 45 : 18));
  }
  look() { const r = [this.dx, this.dy]; this.dx = this.dy = 0; return r; }
}
