// A race against a friend: the screens, the messages, and drawing the other car. race.js has the rules and net.js the connection. app.js hands over what it needs in `on`.
import * as net from './net.js'; import { Race } from './race.js'; import { coarse } from './shapes.js'; import * as T from './vendor/three.js';
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), coins = n => n.toLocaleString('en-GB');
export const KINDS = { endless: { name: 'Endless', says: 'Race until one of you stops', goals: [0] }, time: { name: 'Against the clock', says: 'Furthest when the time runs out wins', goals: [120, 180, 300], unit: g => g / 60 + ' min' }, points: { name: 'First to a score', says: 'Coins 1, close calls 2, smashes 3, knocks 5 or 10', goals: [150, 300, 500], unit: g => g + ' points' } };
let on = null, pick = { kind: 'time', goal: 120 }; const rig = new T.Group(), hull = new T.Group(); rig.matrixAutoUpdate = false; rig.visible = false; rig.add(hull);
export const D = { live: false, over: false, sim: null, them: null };            // `them`: what the other phone last said
export const invited = net.invited;
export function setUp(o) { on = o; addEventListener('pagehide', () => { if (net.connected()) net.send({ t: 'bye' }); }); on.scene.add(rig); }

// ---- meeting up
export function open(note = '', join = false) { stop(); on.show('pair'); net.open({ ready: met, message: hear, lost }, note); if (join) net.accept(); }
export function leave() { if (net.connected()) net.send({ t: 'bye' }); net.leave(); stop(); }
function stop() { D.live = D.over = false; D.sim = D.them = null; rig.visible = false; clearTimeout(D.wait); document.body.classList.remove('race'); $('mark').hidden = true; }
function lost(note = 'The other phone dropped out. Scan a code to race again.') { const was = D.live; stop(); on.ended(was); open(note); }
function met() { D.their = null; net.send({ t: 'car', id: on.car(), kit: on.kit() }); lobby(); }
function lobby() { stop(); on.show('lobby'); const host = net.hosting(); $('lobby').classList.toggle('guest', !host); $('lobbySay').textContent = host ? 'Pick a race' : 'Your friend is picking a race'; if (host) options(); }
function options() {
  $('kinds').innerHTML = Object.entries(KINDS).map(([k, o]) => `<button type="button" data-kind="${k}" aria-pressed="${k === pick.kind}" class="${k === pick.kind ? 'on' : ''}"><b>${o.name}</b><span>${o.says}</span></button>`).join('');
  const o = KINDS[pick.kind]; $('goals').innerHTML = o.unit ? o.goals.map(g => `<button type="button" data-goal="${g}" aria-pressed="${g === pick.goal}" class="${g === pick.goal ? 'on' : ''}">${o.unit(g)}</button>`).join('') : '';
}
$('kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pick = { kind: b.dataset.kind, goal: KINDS[b.dataset.kind].goals[0] }; on.tap(); options(); });
$('goals').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pick.goal = +b.dataset.goal; on.tap(); options(); });
$('startRace').addEventListener('click', () => { on.tap(); deal(); });
$('leaveLobby').addEventListener('click', () => { on.tap(); leave(); on.home(); }); $('leavePair').addEventListener('click', () => { on.tap(); leave(); on.home(); });
$('rematch').addEventListener('click', () => { on.tap(); if (net.hosting()) lobby(); else { net.send({ t: 'again' }); lobby(); } }); $('leaveRace').addEventListener('click', () => { on.tap(); leave(); on.home(); });
function deal() { const m = { t: 'go', seed: 1 + Math.floor(Math.random() * 1e6), ...pick, at: net.now() + 4200 }; net.send(m); start(m); }

// ---- messages
const num = (...v) => v.every(Number.isFinite);
function hear(m) {
  if (m.t === 'car') { D.their = { id: String(m.id), kit: m.kit && typeof m.kit === 'object' ? m.kit : {} }; }
  else if (m.t === 'go' && !net.hosting() && num(m.seed, m.goal, m.at) && KINDS[m.kind]) start(m);
  else if (m.t === 'k' && D.sim && Array.isArray(m.k)) D.sim.take2(m.k.slice(0, 200).map(String));
  else if (m.t === 'hit' && D.sim) { const big = !!m.big; D.sim.points += big ? 10 : 5; on.pop(big ? 'Flattened! +10' : 'Knocked! +5', '#ffc21a'); }
  else if (m.t === 'end' && D.live && num(m.at, m.s, m.p)) { D.theirEnd = m; if (D.race.kind === 'points' && !D.myEnd) finish(); else verdict(); }
  else if (m.t === 'bye') lost('Your friend left the race.');
}
// Where the other car is, twenty times a second: time, along, across, speed, sideways speed, height, flags, points, wave.
function fast(buf) { const a = new Float32Array(buf); if (a.length < 9 || ![...a].every(Number.isFinite) || !D.live) return; if (D.them && a[0] <= D.them.T) return; D.them = { T: a[0], s: a[1], x: a[2], v: a[3], vx: a[4], h: a[5], f: a[6], p: a[7], wave: a[8] }; }
net.onFast(fast);

// ---- the race
function start(m) {
  stop(); D.race = m; D.sim = new Race({ seed: m.seed, side: net.hosting() ? 0 : 1 }); D.live = true; D.myEnd = D.theirEnd = null; D.sent = 0; D.counted = 4; D.view = { s: 12, x: net.hosting() ? 1.7 : -1.7, h: 0, yaw: 0, lead: 0, spin: 0, size: 1 }; D.shown = '';
  document.body.classList.add('race', 'easy'); if (D.car) { hull.remove(D.car); D.car.free(); D.car = null; } const c = D.their || { id: 'blaze', kit: {} }; coarse.on = on.level() < 3; try { D.car = on.make(c.id, c.kit); } catch { D.car = on.make('blaze', {}); } coarse.on = false; D.car.rotation.order = 'YZX'; D.car.position.y = 0.74; hull.add(D.car); on.begin(D.sim);
}
export const clock = () => (net.now() - D.race.at) / 1000;
// Called before the rules move on. Returns how much of `dt` the race should use.
export function before(dt) {
  const S = D.sim, t = clock(); if (t < 0) { const n = Math.ceil(-t); if (n < D.counted && n <= 3) { D.counted = n; on.count(n); } return 0; } if (D.counted > 0) { D.counted = 0; on.count(0); }
  if (D.over) return 0; S.T = Math.abs(S.T - (t - dt)) > 0.25 ? t - dt : S.T + (t - dt - S.T) * 0.1; const m = D.them;
  if (m) { const late = clamp(t - m.T, 0, 0.6), f = m.f | 0; S.rival = Object.assign(S.rival || { waved: false }, { s: m.s + m.v * late, x: clamp(m.x + m.vx * late * 0.6, -6, 6), h: m.h, v: m.v, vx: m.vx, strong: !!(f & 3), size: f & 2 ? 1.7 : 1, wave: m.wave }); } return dt;
}
export function after(dt, now) {
  const S = D.sim, t = clock(), V = D.view; if (S.out.length) net.send({ t: 'k', k: S.out.splice(0) });
  for (const e of S.events) { if (e.e === 'flattened') net.send({ t: 'hit', big: 1 }); else if (e.e === 'shoved' && e.theirs) net.send({ t: 'hit' }); }
  if (now - D.sent > 48) { D.sent = now; net.fast(new Float32Array([Math.max(t, -9), S.s, S.x, S.v, S.vx, S.h, (S.power.turbo > 0 ? 1 : 0) | (S.power.metal > 0 ? 2 : 0) | (S.spin > 0 ? 4 : 0), S.points, S.power.chord > 0 ? S.wave : 0]).buffer); }
  const r = S.rival, k = 1 - Math.exp(-dt * 10); if (r) { V.s += r.v * dt; V.s += (r.s - V.s) * (Math.abs(r.s - V.s) > 25 ? 1 : k); V.x += (r.x - V.x) * k; V.h += (r.h - V.h) * k; }
  const ds = V.s - S.s, lead = Math.abs(ds) > 3 ? -Math.sign(ds) : V.lead; if (lead !== V.lead) { if (V.lead && t > 3) on.passed(lead > 0); V.lead = lead; }
  if (!D.over && !D.myEnd) { const q = D.race; if (q.kind === 'time' && t >= q.goal || q.kind === 'points' && S.points >= q.goal) finish(); }
  // Give the other phone a moment to say how it ended, and then go by what it last said.
}
function finish() { const S = D.sim; D.myEnd = { t: 'end', at: clock(), s: S.s, p: S.points }; net.send(D.myEnd); D.over = true; if (D.theirEnd) verdict(); else D.wait = setTimeout(() => { D.theirEnd ||= { at: 1e9, s: D.view.s, p: D.them?.p || 0 }; verdict(); }, 2500); }
function verdict() {
  if (!D.live || !D.theirEnd) return; if (!D.myEnd) return; clearTimeout(D.wait); const a = D.myEnd, b = D.theirEnd, q = D.race; let win; if (q.kind === 'points') { const x = a.p >= q.goal, y = b.p >= q.goal; win = x && y ? Math.sign(b.at - a.at) : x ? 1 : y ? -1 : Math.sign(a.p - b.p); } else win = Math.abs(a.s - b.s) < 0.5 ? 0 : Math.sign(a.s - b.s);
  D.live = false; rig.visible = false; $('mark').hidden = true; const gap = Math.round(Math.abs(a.s - b.s)); $('won').textContent = win > 0 ? 'You win!' : win < 0 ? 'They win!' : 'A draw!'; $('wonBy').textContent = q.kind === 'points' ? `${a.p} points to ${b.p}` : win ? `${win < 0 ? 'Beaten' : 'Ahead'} by ${coins(gap)} m` : 'Neck and neck'; $('wonFar').textContent = coins(Math.floor(a.s - 12)); $('wonCoins').textContent = coins(D.sim.coins); $('wonPoints').textContent = coins(a.p); $('rematch').firstChild.textContent = 'Race again'; on.done(win);
}

// ---- drawing
const m1 = new T.Matrix4(), v = new T.Vector3();
export function draw(dt, camera, world, w, h) {
  if (!D.live) return; const S = D.sim, V = D.view, r = S.rival, ds = V.s - S.s, f = D.them ? D.them.f | 0 : 0; rig.visible = ds > -24 && ds < 300;
  if (rig.visible) {
    V.spin = f & 4 ? V.spin + dt * 8 : 0; V.yaw += (-Math.atan2(r ? r.vx : 0, Math.max(12, r ? r.v : 0)) * 0.8 - V.yaw) * (1 - Math.exp(-dt * 9)); V.size += ((r ? r.size : 1) - V.size) * (1 - Math.exp(-dt * 8)); world.rest(S.road, V.s, V.x, V.h, rig.matrix, V.yaw + V.spin); rig.matrixWorldNeedsUpdate = true; hull.scale.setScalar(V.size * 1.18); D.car.turn((r ? r.v : 0) * dt / 1.18, [0.18, 0.18]); D.car.live(dt, (r ? r.v : 0) * 0.7, false, V.h <= 0);
    if (f & 1) on.flames(rig.matrix, r.v, D.their?.kit.flame);
  }
  // an arrow over the other car, so you can pick it out of the traffic
  const mark = $('mark'), seen = ds > 7 && ds < 260; mark.hidden = !seen; if (seen) { world.place(S.road, V.s, V.x, V.h + 2.9 * V.size, m1); v.setFromMatrixPosition(m1).project(camera); if (v.z > 1 || Math.abs(v.x) > 1.1) mark.hidden = true; else mark.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`; }
  const q = D.race, gap = Math.round(Math.abs(ds)), left = Math.max(0, Math.ceil(q.goal - Math.max(0, clock()))), top = q.kind === 'time' ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : q.kind === 'points' ? `${S.points}<small> to ${D.them?.p || 0}</small>` : `${coins(Math.max(0, Math.floor(S.s - 12)))}<small>m</small>`, text = `${top}|${gap < 4 ? 'Side by side' : ds < 0 ? gap + ' m ahead' : gap + ' m behind'}|${ds < 0 || gap < 4}`;
  if (text !== D.shown) { D.shown = text; const [a, b, c] = text.split('|'); $('clockwork').innerHTML = a; $('gap').textContent = b; $('gap').classList.toggle('back', c === 'false'); $('clockwork').classList.toggle('hurry', q.kind === 'time' && left <= 10); }
}
