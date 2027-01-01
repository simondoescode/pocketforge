// Two phones, one against one. Each phone is in charge of its own player: where they stand, how hurt they are and when they fall.
// A shot counts where the shooter saw it land. net.js carries the messages; this file decides what they mean.
import * as T from './vendor/three.js';
import * as net from './net.js';
import { GUNS, BLADES, SLOTS, FINISHES, defaults, score, picAt } from './rules.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, num = (v, lo, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
const BEHIND = 95, EVERY = 1 / 30, SAFE = 1.2;
/** Tuning that would make a duel unfair goes back to its starting value while one is on. */
const FAIR = ['raise', 'spread', 'rise', 'drift', 'recover', 'walk', 'sprint', 'aimWalk', 'ready', 'damage', 'far', 'near', 'long', 'rpm', 'head'];

/** g: what this needs from the game. See the call in app.js. */
export function makeDuel(g) {
  const { opts, me, arm, rival, places } = g, d = { live: false, on: false, own: true, to: 10, mine: 0, theirs: 0, room: opts.room, life: 0, safe: 0 };
  let them = null, ready = false, theyReady = false, loaded = false, theyLoaded = false, at = 0, wait = 0, told = 9, states = [], deadLife = -1, spots = [], over = 0, playing = false, stepAt = 0, theirGull = false;
  const fresh = () => { const s = defaults(); return Object.fromEntries(FAIR.map(k => [k, s[k]])); }, FIX = fresh(); d.tune = t => d.live ? { ...t, ...FIX } : t;
  const EVERYTHING = Object.fromEntries(SLOTS.map(k => [k, true])), found = () => d.live && g.picks().found.has(opts.gun), card = (id = d.live ? opts.gun : opts.load.main) => ({ t: 'me', gun: id, side: opts.load.side, blade: opts.load.blade, all: found(), kit: found() ? EVERYTHING : opts.kit[id] || {}, paint: opts.paint[id] || 0, ready }), rules = () => net.send({ t: 'set', room: d.room, own: d.own, to: d.to });

  /* ---------- pairing and the lobby ---------- */
  function pair(note = '') { reset(); g.show('pair'); net.open({ ready: joined, message: hear, fast: heard, lost: () => gone('The other phone dropped out.') }, note); }
  function reset() { Object.assign(d, { live: false, on: false, mine: 0, theirs: 0 }); them = null; ready = theyReady = playing = false; states = []; rival.root.visible = rival.blob.visible = false; }
  function gone(note) { const was = d.live; reset(); if (was) g.stopPlay(); g.closeArmoury(); g.home(); pair(note); }
  function leave() { if (net.connected()) { net.send({ t: 'bye' }); setTimeout(net.leave, 120); } else net.leave(); const was = d.live; reset(); if (was) g.stopPlay(); }
  function joined() { d.room = opts.room; lobby(); net.send(card()); if (net.hosting()) rules(); }
  function lobby(head) { ready = false; $('duelHead').textContent = head || 'Duel'; g.show('lobby'); draw(); }
  const pic = c => `<i class="gunPic" style="${picAt(c.gun)}"></i>`, parts = c => SLOTS.filter(k => c.kit[k]).length;
  function draw() {
    const host = net.hosting(), row = (id, list, now, name) => { $(id).innerHTML = list.map(([v, n]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(now)}" ${host ? '' : 'disabled'}>${n}</button>`).join(''); $(id).querySelectorAll('button').forEach(b => { b.onclick = () => { name(b.dataset.v); ready = theyReady = false; rules(); net.send(card()); draw(); }; }); };
    row('duelRoom', Object.entries(places), d.room, v => { d.room = v; }); row('duelOwn', [[true, 'Your own parts'], [false, 'Plain guns']], d.own, v => { d.own = v === 'true'; }); row('duelTo', [[5, 'First to 5'], [10, 'First to 10'], [20, 'First to 20']], d.to, v => { d.to = +v; });
    const box = (c, name, r) => `<div class="who ${r ? 'ready' : ''}"><small>${name}</small>${c ? `${pic(c)}<b>${GUNS[c.gun].name}</b><span>${GUNS[c.side].name}, ${BLADES[c.blade].name.toLowerCase()}</span><span>${d.own ? `${parts(c)} of ${SLOTS.length} parts${c.paint ? `, ${FINISHES[c.paint].name}` : ''}` : 'Plain'}</span>` : '<b>Joining…</b>'}<em>${r ? 'Ready' : 'Not ready'}</em></div>`;
    $('duelWho').innerHTML = box(card(), 'You', ready) + box(them, 'Them', theyReady); $('duelReady').textContent = ready ? 'Waiting for them' : 'Ready'; $('duelReady').disabled = ready; $('duelNote').textContent = host ? '' : 'The other phone picks the place and the rules.';
  }
  $('duelReady').onclick = () => g.askKit('Duel', 'Ready', () => { g.show('lobby'); if (!them) { draw(); return; } ready = true; g.wake(); net.send(card()); draw(); begin(); }, 'lobby');
  $('duelArms').onclick = () => { ready = false; net.send(card()); g.armoury(); };
  $('duelLeave').onclick = () => { leave(); g.home(); };
  /** Back from the armoury, perhaps with another gun. */
  d.back = () => { net.send(card()); draw(); };
  function begin() { if (!net.hosting() || !ready || !theyReady || playing) return; const m = { t: 'start', room: d.room, own: d.own, to: d.to }; net.send(m); load(m); }

  /* ---------- starting ---------- */
  async function load(m) {
    playing = true; loaded = theyLoaded = false; Object.assign(d, { live: true, on: false, room: m.room, own: m.own, to: m.to, mine: 0, theirs: 0, life: 0 }); states = []; deadLife = -1; over = 0; at = 0; g.closeArmoury();
    await g.place(m.room); if (!d.live) return; spots = floor(); g.begin(); spawn(); g.show('play'); g.banner('Waiting for them', 'Their phone is still loading');
    loaded = true; net.send({ t: 'loaded' }); start();
  }
  function start() { if (!net.hosting() || !loaded || !theyLoaded || at) return; g.picks().share(); const when = net.now() + 3600; net.send({ t: 'go', at: when }); count(when); }
  function count(when) { at = when; told = 4; dress(); }
  /** Every spot on the floor that can be walked to from the start, so nobody comes back inside a wall. */
  function floor() {
    const H = g.hall(), B = g.blocks(), S = g.startAt(), q = .5, seen = new Set(), out = [], free = (x, z) => x > H.x0 + .5 && x < H.x1 - .5 && z > H.z0 + .5 && z < H.z1 - .5 && !B.some(b => b.max[1] > .3 && b.min[1] < 1.8 && x > b.min[0] - .4 && x < b.max[0] + .4 && z > b.min[2] - .4 && z < b.max[2] + .4), todo = [[0, 0]];
    while (todo.length) { const [i, j] = todo.pop(), k = i + ',' + j; if (seen.has(k)) continue; seen.add(k); const x = S[0] + i * q, z = S[1] + j * q; if ((i || j) && !free(x, z)) continue; out.push([x, z]); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } return out;
  }
  /** Somewhere far from the other player and out of their sight. At the start, one at each end. */
  function pickSpot() {
    const S = g.startAt(), first = !d.life; if (first && net.hosting()) return S; const from = first ? V(S[0], 1.4, S[1]) : V(rival.p.x, 1.4, rival.p.z); let best = S, top = -1;
    for (let i = 0; i < 60; i++) { const s = spots[Math.floor(Math.random() * spots.length)]; if (!s) break; const far = Math.hypot(s[0] - from.x, s[1] - from.z), v = far + (g.clear(from, V(s[0], 1.4, s[1])) ? 0 : 9); if (v > top) { top = v; best = s; } } return best;
  }
  function spawn() {
    g.picks().forfeit(); g.rearm(); net.send(card()); const [x, z] = pickSpot(), H = g.hall(); d.life++; d.safe = SAFE; g.reborn(x, z);
    // Face the way with the longest clear view towards the middle.
    const eye = V(x, 1.5, z), cx = (H.x0 + H.x1) / 2, cz = (H.z0 + H.z1) / 2; let top = -1; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, dir = V(-Math.sin(a), 0, -Math.cos(a)), t = Math.min(14, g.trace(eye, dir).t) + 4 * (dir.x * (cx - x) + dir.z * (cz - z)) / (Math.hypot(cx - x, cz - z) || 1); if (t > top) { top = t; me.yaw = a; } }
  }
  d.spawn = spawn;
  /** Puts the other player's gun and paint in their hands. */
  function dress() { if (!them) return; g.hold(rival, them.gun, d.own || them.all ? them.kit : {}, d.own ? them.paint : 0); }

  /* ---------- messages ---------- */
  function hear(m) {
    if (m.t === 'me' && GUNS[m.gun]) { them = { gun: m.gun, side: GUNS[m.side] ? m.side : 'g17', blade: BLADES[m.blade] ? m.blade : 'knife', all: !!m.all, kit: Object.fromEntries(SLOTS.map(k => [k, !!m.kit?.[k]])), paint: FINISHES[m.paint] ? m.paint : 0 }; theyReady = !!m.ready; if (d.live) dress(); else if (g.at() === 'lobby') draw(); begin(); }
    else if (m.t === 'set' && !net.hosting() && places[m.room]) { Object.assign(d, { room: m.room, own: !!m.own, to: num(m.to, 1, 50) }); ready = false; if (g.at() === 'lobby') draw(); }
    else if (m.t === 'start' && !net.hosting() && !playing && places[m.room]) load({ room: m.room, own: !!m.own, to: num(m.to, 1, 50) });
    else if (m.t === 'loaded') { theyLoaded = true; start(); }
    else if (m.t === 'go' && !net.hosting() && Number.isFinite(m.at)) count(m.at);
    else if (m.t === 'bye') { net.leave(); gone('The other player left.'); }
    else if (!d.live) return;
    else if (m.t === 's' && Array.isArray(m.p) && m.p.every(Number.isFinite) && !rival.dead) theirShot(m);
    else if (m.t === 'h' && m.life === d.life && !me.dead && d.on && (d.safe <= 0 || (m.by && m.by !== 'melee'))) { g.hurt(rival, num(m.dmg, 0, 999)); if (me.dead) fell({ zone: m.zone, far: num(m.far, 0, 99), by: m.by }); }
    else if (m.t === 'p') g.picks().hear(m);
    else if (m.t === 'b') g.breaks().heard(m);
    else if (m.t === 'w') { if (!rival.dead) { rival.swing(); g.play('whoosh', { at: rival.at(0, 1.3, 0), gain: 1, echo: .1 }); } }
    else if (m.t === 'k') killed(m);
    else if (m.t === 'st') g.streaks().theirs(m.id, num(m.x, -40, 40), num(m.z, -60, 40));
    else if (m.t === 'took') g.streaks().taken(true);
    else if (m.t === 'gd') g.streaks().downed();
  }
  function theirShot(m) {
    const from = V(...rival.at(.085, rival.crouch ? .93 : 1.43, -.84)), to = V(...m.p), eye = g.eye(); if (!m.q) g.fx().enemy(from, eye);
    g.play(`${them?.gun || 'l85'}.${m.q ? 'quiet' : 'shot'}`, { at: from.toArray(), gain: m.q ? .8 : 1.7, echo: .35, blocked: !g.clear(from, eye) }); if (Array.isArray(m.n) && m.n.every(Number.isFinite)) g.fx().wall(to, V(...m.n), String(m.m), .5);
    // A near miss cracks past the ear.
    const dir = to.clone().sub(from), L = dir.length(); dir.divideScalar(L || 1); const k = eye.clone().sub(from).dot(dir); if (k > 1 && k < L && from.clone().addScaledVector(dir, k).distanceTo(eye) < .9) g.play('hit', { at: from.addScaledVector(dir, k).toArray(), gain: .7, pitch: .2 });
  }
  /** We fell. `by` is a streak's name when a gun didn't do it. */
  function fell(w) { g.picks().fell(me); if (w.by !== 'self') d.theirs++; net.send({ t: 'k', zone: w.zone, far: w.far, by: w.by }); g.banner(w.by === 'tide' ? 'The tide took you' : w.by === 'self' ? 'Your own tide took you' : w.by === 'gull' ? 'Their gull got you' : w.by === 'melee' ? `Their ${BLADES[them?.blade || 'knife'].name.toLowerCase()} got you` : `Shot by their ${GUNS[them?.gun || 'l85'].name}`, `Back in a moment. ${d.mine} – ${d.theirs}`); ended(); }
  d.drowned = theirs => fell({ zone: 'body', far: 0, by: theirs ? 'tide' : 'self' });
  function killed(m) {
    const p = V(rival.p.x - me.p.x, 0, rival.p.z - me.p.z).normalize(); deadLife = rival.life || 0; if (!rival.dead) rival.kill(p); g.picks().fell(rival); if (m.by === 'self') { g.banner('They drowned themselves', 'No point for that one'); return; }
    d.mine++; const close = m.by === 'melee'; g.credit(m.by && !close ? [[{ gull: 'Tin Gull', tide: 'High Tide' }[m.by] || 'Streak', 100]] : score(m.zone, num(m.far, 0, 99), close), !m.by || close, m.zone === 'head', close); ended();
  }
  function ended() { if (!over && Math.max(d.mine, d.theirs) >= d.to) over = 1.6; }
  function finish() { const w = d.mine === d.theirs ? 'A draw' : d.mine > d.theirs ? 'You won' : 'They won'; d.on = d.live = playing = false; ready = theyReady = false; rival.root.visible = rival.blob.visible = false; g.stopPlay(); lobby(`${w}, ${d.mine} – ${d.theirs}`); net.send(card()); }

  /* ---------- each frame ---------- */
  function heard(a) {
    if (a.length < 15 || a[0] !== 1 || !d.live || !a.slice(0, 12).every(Number.isFinite)) return; const s = { t: a[1], x: a[2], y: a[3], z: a[4], yaw: a[5], pitch: a[6], vx: a[7], vz: a[8], f: a[9], hp: a[10], life: a[11], g: Number.isFinite(a[12]) ? V(a[12], a[13], a[14]) : null };
    if (states.length && s.t <= states[states.length - 1].t) return; states.push(s); if (states.length > 24) states.shift();
  }
  let sendT = 0;
  function tell(dt) {
    sendT -= dt; if (sendT > 0 || !at) return; sendT = EVERY; const u = g.streaks().gull, f = (me.crouch ? 1 : 0) | (me.dead ? 2 : 0) | (arm.reload ? 4 : 0) | (me.ground ? 8 : 0);
    net.fast(new Float32Array([1, net.now() - at, me.p.x, me.p.y, me.p.z, me.yaw, me.pitch, me.v.x, me.v.z, f, me.hp, d.life, u ? u.p.x : NaN, u ? u.p.y : NaN, u ? u.p.z : NaN]));
  }
  function follow(dt) {
    const q = rival, now = net.now() - at - BEHIND; if (!states.length) return; let i = states.length - 1; while (i > 0 && states[i].t > now) i--; const a = states[i], b = states[i + 1] || a, late = Math.min(120, Math.max(0, now - a.t)) / 1000, k = b === a ? 0 : Math.min(1, Math.max(0, (now - a.t) / (b.t - a.t))), jump = b.life !== a.life || Math.hypot(b.x - a.x, b.z - a.z) > 3, s = jump && k > .5 ? b : a, m = jump ? 0 : k;
    if (s.life > deadLife && !(s.f & 2) && (q.dead || q.life !== s.life)) { q.reset(s.x, s.y, s.z, 100); q.life = s.life; q.yaw = s.yaw; }
    if ((s.f & 2) && !q.dead && q.life === s.life) { deadLife = s.life; q.kill(V(q.p.x - me.p.x, 0, q.p.z - me.p.z).normalize()); }
    if (!q.dead) {
      q.p.set(lerp(s.x, b.x, m) + (b === a ? a.vx * late : 0), lerp(s.y, b.y, m), lerp(s.z, b.z, m) + (b === a ? a.vz * late : 0)); q.yaw = s.yaw + Math.atan2(Math.sin(b.yaw - s.yaw), Math.cos(b.yaw - s.yaw)) * m; q.pitch = lerp(s.pitch, b.pitch, m); q.hp = s.hp; q.loading = !!(s.f & 4); q.crouch = lerp(q.crouch || 0, s.f & 1 ? .5 : 0, 1 - Math.exp(-dt * 14));
      const c = Math.cos(q.yaw), n = Math.sin(q.yaw); q.v = s.vx * c - s.vz * n; q.vf = -s.vx * n - s.vz * c; const sp = Math.hypot(s.vx, s.vz); stepAt -= sp * dt; if (stepAt < 0 && sp > 1 && s.f & 8) { stepAt = 1.8; g.play('step', { at: q.p.toArray(), gain: s.f & 1 ? .25 : .9, echo: .15, blocked: !g.clear(V(q.p.x, .5, q.p.z), g.eye()) }); }
    }
    const gull = states[states.length - 1].g; if (gull && !theirGull) g.banner('Tin Gull', 'It’s after you. Shoot it down'); theirGull = !!gull; g.streaks().ghost(gull, dt); q.update(dt, g.probes());
  }
  /** Runs in place of the practice targets. */
  d.step = dt => {
    if (!d.live) return; if (at) { const left = (at - net.now()) / 1000, n = Math.ceil(left); if (!d.on) { if (n < told && n > 0) { told = n; g.banner(String(n), `First to ${d.to}`); g.play('go', { gain: .35 }); } if (left <= 0) { d.on = true; g.banner('Go', '', true); g.play('go', { gain: .6, pitch: 0 }); g.ready(); } } }
    d.safe = Math.max(0, d.safe - dt); tell(dt); follow(dt); if (over && (over -= dt) <= 0) { over = 0; finish(); }
  };
  /** Our own shot, for their eyes and ears. */
  d.shot = (p, quiet, wall) => { d.safe = 0; const r = v => Math.round(v * 100) / 100; net.send({ t: 's', p: [r(p.x), r(p.y), r(p.z)], q: quiet ? 1 : 0, ...(wall ? { n: [wall.n.x, wall.n.y, wall.n.z], m: wall.m } : {}) }); };
  d.hit = (dmg, zone, far, by) => net.send({ t: 'h', dmg: Math.round(dmg * 10) / 10, zone, far: Math.round(far), life: rival.life, by });
  /** We swung at something: it shows on their phone whether or not it lands. */
  d.swung = () => { d.safe = 0; net.send({ t: 'w' }); };
  d.used = (id, x, z) => net.send({ t: 'st', id, x, z }); d.took = () => net.send({ t: 'took' }); d.shotGull = () => net.send({ t: 'gd' });
  Object.assign(d, { hosting: net.hosting, send: net.send, dressed: () => net.send(card()), pair, leave, lobby, net, score: () => `${d.mine} – ${d.theirs}`, peek: () => ({ states: states.length, at, them, ready, theyReady }) });
  return d;
}
