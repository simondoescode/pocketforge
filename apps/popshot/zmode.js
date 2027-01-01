// Zombies, the mode: ties the rounds in horde.js and the figures in undead.js to the game, and draws the crate, the pick-ups and the shop.
import * as T from './vendor/three.js';
import { Zombie } from './undead.js';
import { makeHorde, GOODS, GUN_PRICE, POWER, DROPS, PAY } from './horde.js';
import { GUNS, SLOTS } from './rules.js';

const R = (a, b) => a + Math.random() * (b - a), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), $ = id => document.getElementById(id), MAGS = 6, UP = V(0, 1, 0);
const DRAWN = { full: '<path d="M8 20V9l2-4h4l2 4v11zM8 12h8M8 16h8"/>', glass: '<path d="M7 7l10 10M5 9a2.200 2.200 0 1 1 4-4M19 15a2.200 2.200 0 1 1-4 4M12 4v3M4 12h3"/>', pay: '<path d="M5 8h6M8 5v6M13 16l6-6M13 10l6 6"/><circle cx="16" cy="13" r="6"/>', quiet: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>' };

/** g: what the mode needs from the game. See the call in app.js. */
export function makeZombies(g) {
  const horde = makeHorde(), { me, arm, game, opts } = g; let pool = [], night = false, torch = null, shut = false, lastGuide = '';
  const z = { horde, own: {}, guns: [], bags: {}, spare: 0, earned: 0, first: null };
  const on = () => game.mode === 'zombies' && game.on, left = () => horde.left();

  /* ---------- things lying about ---------- */
  const props = new T.Group(); props.visible = false; g.scene.add(props);
  const column = (r, h, c) => { const q = new T.CylinderGeometry(r, r, h, 20, 1, true); q.translate(0, h / 2, 0); return new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(...c) } }, vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; varying float h; void main(){ gl_FragColor = vec4(c * pow(1. - h, 2.2) * .2, 1.); }' })); };
  const flat = q => { const o = q.index ? q.toNonIndexed() : q; o.deleteAttribute('uv'); return o; }, box = (w, h, d, x, y, zz, c) => { const q = flat(new T.BoxGeometry(w, h, d)), n = q.attributes.position.count, a = new Float32Array(n * 3); q.translate(x, y, zz); for (let i = 0; i < n; i++) a.set(c, i * 3); q.setAttribute('color', new T.BufferAttribute(a, 3)); return q; };
  const olive = [.11, .13, .06], steel = [.1, .11, .11], bits = [box(1.05, .44, .6, 0, .26, 0, olive), box(1.09, .05, .64, 0, .47, 0, steel), box(1.09, .05, .64, 0, .06, 0, steel), box(.3, .1, .02, 0, .3, -.311, [.75, .5, .12]), box(.3, .1, .02, 0, .3, .311, [.75, .5, .12])]; for (const x of [-.38, .38]) bits.push(box(.07, .48, .64, x, .26, 0, steel)); for (const x of [-.27, .27]) bits.push(box(.09, .09, .03, x, .43, -.32, [.3, .3, .28]));
  const crate = new T.Group(), glow = column(.5, 3.4, [.35, 1, .3]); crate.add(new T.Mesh(T.mergeGeometries(bits), new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .2, emissive: 0x1a2412, emissiveIntensity: .8 })), glow); crate.visible = false; props.add(crate); let fall = 0;
  const badge = k => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(14,20,12,.85)'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#ffd34d'; x.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const i = new Image(); i.onload = () => { x.drawImage(i, 22, 22, 84, 84); t.needsUpdate = true; }; i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 24 24" fill="none" stroke="#ffd34d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${DRAWN[k]}</svg>`)}`; const o = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(.52, .52), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, fog: false })); m.position.y = .8; o.add(m, column(.26, 1.9, [1, .75, .2])); o.face = m; o.visible = false; props.add(o); return o; };
  const badges = Object.fromEntries(Object.keys(DROPS).map(k => [k, badge(k)]));

  /* ---------- what the horde can do to the world ---------- */
  const at = q => [q.p.x, q.p.y + 1.2, q.p.z], puff = q => g.fx().wall(V(q.p.x + R(-.25, .25), q.p.y + .03, q.p.z + R(-.25, .25)), UP, 'stone', .35);
  const WORLD = {
    dark: false, rise(q) { puff(q); puff(q); g.sound('dig', { at: at(q), gain: 1, echo: .2 }); if (Math.random() < .5) g.sound('groan', { at: at(q), gain: .9, echo: .3, delay: .5, pitch: .12 }); },
    groan(q) { g.sound(q.kind === 'runner' ? 'shriek' : 'groan', { at: at(q), gain: q.kind === 'brute' ? 1.6 : 1.1, echo: .3, pitch: q.kind === 'brute' ? .02 : .14, slow: q.kind === 'brute' ? .68 : 1 }); },
    hit(q, dmg) { g.sound('swipe', { at: at(q), gain: 1 }); g.hurt(q, dmg); const d = Math.hypot(me.p.x - q.p.x, me.p.z - q.p.z) || 1; me.v.x += (me.p.x - q.p.x) / d * 2.2; me.v.z += (me.p.z - q.p.z) / d * 2.2; }, miss(q) { g.sound('swipe', { at: at(q), gain: .5 }); },
    round(n) { g.banner(`Round ${n}`, n % 5 ? n === 4 ? 'Some of them run now' : `${horde.total} to put down` : 'Something big is coming', n % 5 === 0); g.sound('toll', { gain: .8, echo: .4 }); land(); },
    clear(n) { g.banner(`Round ${n} done`, 'The supply crate is open', true); g.sound('earned', { gain: .6 }); const p = 50 * n; award(p, 'Round survived', 0); ration(); },
    drop(d) { const b = badges[d.k]; b.position.set(d.x, d.y, d.z); b.visible = true; g.sound('earned', { at: [d.x, d.y + 1, d.z], gain: .6 }); },
    take(k) { const d = DROPS[k]; badges[k].visible = false; g.banner(d.name, d.does, true); g.sound('coins', { gain: .7 }); g.sound('earned', { gain: .6 }); if (k === 'full') fill(); if (k === 'quiet') for (const q of pool) if (q.in && !q.dead) { down(q, V(R(-1, 1), 0, R(-1, 1)).normalize()); award(PAY.kill, null, 0); } },
  };
  function land() { const c = horde.place(); if (!c) return; crate.position.set(c.x, c.y + 9, c.z); crate.rotation.y = R(0, 3); crate.visible = true; fall = 1; shut = false; }
  const award = (n, name, i) => { if (horde.pay > 0) n *= 2; game.points += n; z.earned += n; if (name) g.pop(name, n, i); };
  function down(q, d) { q.hp = 0; q.hit(d, 'body'); q.kill(d); game.kills++; opts.scrap += 40; horde.fell(q); g.sound('groan', { at: at(q), gain: .7, echo: .2, pitch: .2, slow: 1.3 }); }

  /* ---------- guns, ammo ---------- */
  const mag = id => g.fitOf(id).mag, most = id => Math.max(40, mag(id) * MAGS);
  /** A magazine for each gun between rounds, whatever else happens. */
  const ration = () => { z.spare = Math.min(most(opts.gun), z.spare + mag(opts.gun)); for (const id of z.guns) if (id !== opts.gun && z.bags[id]) z.bags[id].spare = Math.min(most(id), z.bags[id].spare + mag(id)); };
  function stow() { z.bags[opts.gun] = { ammo: arm.ammo, spare: z.spare }; }
  function take(id) { const b = z.bags[id] ||= { ammo: mag(id), spare: most(id) }; g.arms(id); arm.ammo = Math.min(b.ammo, g.gun().mag); z.spare = b.spare; }
  function swap() { if (z.guns.length < 2) { g.banner('One gun', 'The supply crate sells more'); return; } stow(); take(z.guns[(z.guns.indexOf(opts.gun) + 1) % z.guns.length]); arm.rxv += 1.4; g.sound('raise', { gain: .6 }); }
  function fill() { for (const id of z.guns) z.bags[id] = { ammo: mag(id), spare: most(id) }; arm.ammo = g.gun().mag; z.spare = most(opts.gun); }
  /** Nothing left to fire: the stock will do. */
  function bash() {
    if ((z.bashIn || 0) > 0) return; z.bashIn = .7; arm.zv -= 3.4; arm.rxv -= 2; arm.ryv += 3; g.sound('whoosh', { gain: .4 }); let best = null, near = 2.1; for (const q of pool) { if (!q.in || q.dead) continue; const x = q.p.x - me.p.x, y = q.p.z - me.p.z, d = Math.hypot(x, y); if (d < near && (x * g.fwd.x + y * g.fwd.z) / (d || 1) > .55) { near = d; best = q; } }
    if (best) { const p = best.mark(0, V()); g.wound(best, { zone: 'body', t: near }, g.fwd.clone(), p, 60 + best.max * .25); best.flinch = 1; best.stagger = .5; }
  }

  /* ---------- the shop ---------- */
  const level = k => z.own[k] || 0, price = k => GUNS[k] ? GUN_PRICE[k] : GOODS[k].price(level(k));
  const picture = id => { const i = Object.keys(GUNS).indexOf(id); return `<i class="gunPic" style="background-position:0 ${i * 25}%"></i>`; };
  function card(k) {
    const gunCard = !!GUNS[k], cost = price(k), had = gunCard && z.guns.includes(k), full = k === 'ammo' && z.spare >= most(opts.gun) && arm.ammo >= g.gun().mag && z.guns.every(id => id === opts.gun || z.bags[id].spare >= most(id)), done = cost == null || had || full || (k === 'vest' && me.armour >= 99.5), free = k === 'ammo' && !done && game.points < cost && arm.ammo + z.spare <= 0;
    return `<button type="button" data-buy="${k}" class="${gunCard ? 'isGun' : ''}${done ? ' done' : game.points < cost && !free ? ' short' : ''}" ${done || (game.points < cost && !free) ? 'aria-disabled="true"' : ''}>${gunCard ? picture(k) : ''}<b>${gunCard ? GUNS[k].name : GOODS[k].name}</b><span>${gunCard ? had ? 'You have it' : z.guns.length > 1 ? `Swaps for the ${GUNS[opts.gun].name}` : 'Carry it as well' : full ? 'Both are full' : k === 'vest' && done ? 'Yours is full' : typeof GOODS[k].does === 'function' ? GOODS[k].does(level(k)) : GOODS[k].does}</span><em>${had ? '' : done ? full || k === 'vest' ? '' : 'Yours' : free ? 'One magazine, free' : cost.toLocaleString('en-GB')}</em></button>`;
  }
  function stall() { $('shopPoints').textContent = game.points.toLocaleString('en-GB'); $('shopGoods').innerHTML = Object.keys(GOODS).map(card).join(''); $('shopGuns').innerHTML = Object.keys(GUNS).map(card).join(''); }
  /** Puts a gun in their hands. With two already, the one in hand is left behind and returned. */
  function give(k, bag) { stow(); let left = null; if (z.guns.includes(k)) bag = null; else if (z.guns.length > 1) { left = { id: opts.gun, bag: z.bags[opts.gun] }; delete z.bags[opts.gun]; z.guns[z.guns.indexOf(opts.gun)] = k; } else z.guns.push(k); if (bag) z.bags[k] = bag; else delete z.bags[k]; take(k); return left; }
  function openShop() { shut = true; stow(); g.show('shop'); g.stop(); g.sound('crate', { gain: .8 }); stall(); $('leaveShop').focus({ preventScroll: true }); }
  function closeShop() { g.show('play'); g.go(); }
  function buy(k) {
    const cost = price(k); if (cost == null) return; if (game.points < cost) { if (k === 'ammo' && arm.ammo + z.spare <= 0) { arm.ammo = g.gun().mag; stow(); g.sound('crate', { gain: .8 }); stall(); } else g.sound('dry', { gain: .6 }); return; }
    if (GUNS[k]) { if (z.guns.includes(k)) return; give(k); } else if (k === 'vest') { if (me.armour >= 99.5) return; me.armour = 100; } else if (k === 'ammo') { if (document.querySelector('[data-buy=ammo].done')) return; fill(); } else { z.own[k] = level(k) + 1; if (k === 'armour') me.hp = 160; }
    game.points -= cost; g.sound('coins', { gain: .8 }); g.sound('raise', { gain: .5 }); const was = document.activeElement?.dataset?.buy; stall(); document.querySelector(`[data-buy="${was}"]`)?.focus({ preventScroll: true });
  }
  $('shop').addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (b) buy(b.dataset.buy); }); $('leaveShop').onclick = closeShop; $('openShop').onclick = () => { if (on() && near() < 2.4) openShop(); };
  const near = () => crate.visible && !fall ? Math.hypot(me.p.x - crate.position.x, me.p.z - crate.position.z) + Math.max(0, Math.abs(me.p.y - crate.position.y) - 1.5) * 3 : 99;

  /* ---------- on screen ---------- */
  const spot = V();
  function guide() {
    const e = $('guide'), show = crate.visible && !me.dead, d = near(), by = show && d < 2.4; $('openShop').hidden = !by; if (!show || by) { if (lastGuide !== '-') { lastGuide = '-'; e.hidden = true; } return; }
    spot.set(crate.position.x, crate.position.y + 1.2, crate.position.z).project(g.camera); const W = innerWidth, H = innerHeight, back = spot.z > 1; let x = spot.x * (back ? -1 : 1), y = back ? -1 : spot.y; if (back) x = x >= 0 ? 1 : -1; x = Math.max(-.86, Math.min(.86, x)); y = Math.max(-.35, Math.min(.62, back ? -.1 : y)); const m = Math.hypot(me.p.x - crate.position.x, me.p.z - crate.position.z);
    e.hidden = false; e.style.transform = `translate(${((x + 1) / 2 * W).toFixed(0)}px, ${((1 - y) / 2 * H).toFixed(0)}px) translate(-50%, -50%)`; const t = `${m.toFixed(0)} m`; if (t !== lastGuide) { lastGuide = t; $('guideFar').textContent = t; } e.style.opacity = horde.phase === 'rest' ? 1 : .55;
  }
  let perks = ''; function hud() {
    const t = [horde.glass > 0 && `${DROPS.glass.name} ${Math.ceil(horde.glass)}`, horde.pay > 0 && `${DROPS.pay.name} ${Math.ceil(horde.pay)}`, z.own.wind && GOODS.wind.name].filter(Boolean).join(' · '); if (t !== perks) { perks = t; $('perks').textContent = t; } guide();
  }

  const lit = v => { night = v; if (v && !torch) { torch = new T.SpotLight(0xffe2b0, 34, 26, .5, .65, 1.35); torch.target.position.set(0, -.02, -1); torch.position.set(.12, -.1, 0); torch.add(torch.target); torch.target.position.set(-.1, .02, -6); } if (v) { g.camera.add(torch); g.scene.add(g.camera); } else if (torch) { g.camera.remove(torch); } g.dusk(v ? g.sky() ? .15 : .36 : 1); };
  return Object.assign(z, {
    on, swap, bash, hud, closeShop, openShop, stall, buy, near, get pool() { return pool; }, get torch() { return torch; },
    /** Fetches and builds them the first time. */
    async load(step) { await step('Digging them up', .2); await Zombie.load('./zombies.bin'); const want = g.full() ? 12 : 9; while (pool.length < want) { const q = new Zombie(g.scene); q.onLand = w => g.sound('fall', { at: [w.p.x, w.p.y, w.p.z], gain: .8, echo: .15 }); q.dead = 9; q.root.visible = q.blob.visible = false; pool.push(q); if (pool.length % 3 === 0) await step('Digging them up', .2 + pool.length * .03); } pool.forEach(q => q.shades(g.full())); lit(true); },
    begin() {
      Object.assign(z, { own: {}, guns: [opts.gun], bags: {}, earned: 0, first: opts.gun, bashIn: 0 }); z.spare = most(opts.gun); arm.ammo = g.gun().mag; props.visible = true; crate.visible = false; for (const k in badges) badges[k].visible = false; horde.enter(g.map()); for (const q of pool) { q.dead = 9; q.in = false; q.root.visible = q.blob.visible = false; }
      horde.begin(pool, g.full() ? 10 : 7); g.banner('Zombies', 'They come in rounds. How long can you last?'); lit(true); document.body.classList.add('zed');
    },
    /** Puts everything back as it was for the other modes. */
    end() { if (!night) return; props.visible = false; lit(false); horde.on = false; document.body.classList.remove('zed'); $('guide').hidden = $('openShop').hidden = true; lastGuide = '-'; z.handBack(); },
    /** Back to the gun they came in with. */
    handBack() { if (z.first && opts.gun !== z.first) g.arms(z.first); z.first = null; },
    step(dt) {
      WORLD.dark = g.streaks().dark > 0; z.bashIn = Math.max(0, (z.bashIn || 0) - dt); if (g.streaks().row > 10) g.streaks().row = 0;
      horde.update(dt, { x: me.p.x, y: me.p.y, z: me.p.z, fx: -Math.sin(me.yaw), fz: -Math.cos(me.yaw), dead: me.dead }, WORLD); for (const q of pool) if (q.in || q.dead < 3) q.update(dt, g.probes());
      if (fall) { fall += dt; const y = horde.crate.y; crate.position.y = Math.max(y, y + 9 - 4.9 * (fall - 1) ** 2 * 1.4); if (crate.position.y <= y) { fall = 0; g.sound('thud', { at: [crate.position.x, y, crate.position.z], gain: .9, echo: .3 }); g.fx().wall(V(crate.position.x, y + .05, crate.position.z), UP, 'wood', .4); } }
      for (const k in badges) { const b = badges[k]; if (!b.visible) continue; const d = horde.drops.find(q => q.k === k); if (!d) { b.visible = false; continue; } b.face.rotation.y = Math.atan2(g.camera.position.x - d.x, g.camera.position.z - d.z); b.face.position.y = .85 + Math.sin(d.t * 3) * .07; b.visible = d.t > 5 || d.t % .5 > .15; if (!b.visible) b.visible = d.t > 0 && d.t % .3 > .1; }
      // The torch is turned down for anyone right in front of you, or they would be nothing but glare.
      { let d = 9; for (const q of pool) if (q.in && !q.dead) { const x = q.p.x - me.p.x, y = q.p.z - me.p.z; if (x * g.fwd.x + y * g.fwd.z > 0) d = Math.min(d, Math.hypot(x, y)); } torch.intensity += (34 * Math.max(.05, Math.min(1, (d / 5) ** 1.5)) - torch.intensity) * (1 - Math.exp(-dt * 9)); }
      glow.visible = near() > 3; for (const k in badges) badges[k].children[1].visible = badges[k].position.distanceTo(me.p) > 2.5;
      if (near() > 2.6) shut = false; else if (near() < 1.3 && !shut && !me.dead && horde.phase === 'rest') openShop();
    },
    /** A bullet, or the stock, has landed. Returns true if it was the end of them. */
    struck(q, zone, dmg) { const big = q.kind === 'brute', d = horde.glass > 0 && !big ? 1e5 : dmg * POWER[level('power')] * (horde.glass > 0 ? 3 : 1); q.hp -= d; if (zone === 'legs' && q.hp > 0) horde.legs(q, d / q.max); award(PAY.hit, null, 0); return q.hp <= 0; },
    fell(q, zone) { opts.scrap += 40; award(q.kind === 'brute' ? PAY.brute : zone === 'head' ? PAY.head : PAY.kill, zone === 'head' ? 'Headshot' : q.kind === 'brute' ? 'Big one' : 'Down', 0); horde.fell(q); g.sound('groan', { at: at(q), gain: .6, echo: .2, pitch: .2, slow: 1.3 }); },
    streak(q, d) { if (!q.in) return; down(q, d); award(50, 'Streak kill', 0); },
    /** Out of health. True if they are getting back up. */
    saved() { if (!z.own.wind) return false; z.own.wind = 0; Object.assign(me, { dead: 0, hp: g.maxHp(), calm: 9, rollK: 0, rollV: 0 }); for (const q of pool) if (q.in && !q.dead && Math.hypot(q.p.x - me.p.x, q.p.z - me.p.z) < 5) { q.flinch = 1; q.stagger = 1.2; q.h.wait = 2; q.swing = 0; } g.banner('Second wind', 'Up you get', true); g.sound('earned', { gain: .8 }); return true; },
    give, /** Two magazines for each gun. Returns how many went to the one in hand. */
    ammo(ask) { if (ask) return z.guns.some(id => (id === opts.gun ? z.spare : z.bags[id]?.spare ?? 0) < most(id)) ? 1 : 0; const n = Math.min(most(opts.gun) - z.spare, mag(opts.gun) * 2); let any = n; z.spare += n; for (const id of z.guns) if (id !== opts.gun && z.bags[id]) { const b = z.bags[id], e = Math.min(most(id) - b.spare, mag(id) * 2); b.spare += e; any += e; } return any > 0 ? Math.max(1, n) : 0; },
    left, level, health: () => z.own.armour ? 160 : 100, pace: () => z.own.boots ? 1.125 : 1, quick: () => z.own.hands ? 1.5 : 1, clock: () => horde.phase === 'rest' ? horde.round ? `Round ${horde.round + 1} in ${Math.ceil(horde.t)}` : `They are coming` : `Round ${horde.round} · ${left()} left`,
  });
}
