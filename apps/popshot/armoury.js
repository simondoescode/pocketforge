// The armoury: the gun hangs in the light, a line runs from each fitting to its card, and scrap or kills buy what's on it.
import * as T from './vendor/three.js';
import { GUNS, SLOTS, PRICES, FINISHES, fit, picAt } from './rules.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, R = (a, b) => a + Math.random() * (b - a), num = n => Math.round(n).toLocaleString('en-GB');
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = { sight: 'Sight', muzzle: 'Muzzle', barrel: 'Barrel', grip: 'Grip', mag: 'Magazine', laser: 'Laser', stock: 'Stock', ammo: 'Ammo', paint: 'Finish' }, ODD = { r870: { muzzle: 'Choke', grip: 'Pump', mag: 'Tube' }, k98: { grip: 'Bolt' } };
const CARDS = ['muzzle', 'laser', 'barrel', 'sight', 'stock', 'grip', 'mag', 'ammo', 'paint'];
/** Where to look for each part: [z, y, turn, tilt, closeness]. */
const NEAR = { sight: [-.05, .075, -.95, .3, 1.9], muzzle: [-.5, 0, -1, .12, 1.8], barrel: [-.42, .01, -.85, .16, 1.5], grip: [-.27, -.01, -.95, .08, 1.5], mag: [.06, -.1, -.95, .02, 1.4], laser: [-.31, .055, -1, .32, 1.9], stock: [.2, .03, -.95, .2, 1.4], ammo: [.2, -.01, -1.3, .06, 1.7], paint: [-.06, 0, -1.2, .2, 1.35] };
const SPOT = {
  l85: {}, m4: { laser: [-.3, .04, -1, .32, 1.9], stock: [.14, -.01, -.95, .2, 1.4], ammo: [.14, -.02, -1.3, .06, 1.7], sight: [-.1, .06, -.95, .28, 1.9], muzzle: [-.55, 0, -1, .12, 1.7], barrel: [-.42, .0, -.85, .16, 1.6], grip: [-.3, -.02, -.95, .06, 1.6], mag: [-.16, -.09, -.95, .04, 1.5], paint: [-.12, 0, -1.2, .2, 1.3] },
  mp5: { laser: [-.27, .047, -1, .32, 1.9], stock: [.17, .0, -.95, .2, 1.4], ammo: [.17, -.02, -1.3, .06, 1.7], sight: [-.07, .05, -.95, .28, 1.9], muzzle: [-.44, 0, -1, .12, 1.7], barrel: [-.36, .01, -.85, .16, 1.7], grip: [-.25, -.02, -.95, .06, 1.7], mag: [-.15, -.09, -.95, .04, 1.5] },
  r870: { laser: [-.42, .018, -1, .3, 1.9], stock: [.18, -.03, -.95, .2, 1.4], ammo: [.18, -.05, -1.3, .06, 1.7], sight: [-.13, .03, -.95, .3, 1.9], muzzle: [-.52, 0, -1, .12, 1.8], barrel: [-.42, .0, -.85, .2, 1.4], grip: [-.31, -.02, -.95, .06, 1.7], mag: [-.45, -.02, -.95, .02, 1.6] },
  k98: { laser: [-.4, .023, -1, .3, 1.9], stock: [.18, -.03, -.95, .2, 1.4], ammo: [.18, -.05, -1.3, .06, 1.7], sight: [-.13, .04, -.95, .28, 1.7], muzzle: [-.6, 0, -1, .12, 1.8], barrel: [-.48, .0, -.85, .16, 1.3], grip: [-.03, 0, .8, .25, 1.8], mag: [-.11, -.05, -.95, .0, 1.7] },
  g17: { laser: [-.15, -.03, -1, .1, 2.3], stock: [.1, -.07, -.95, .2, 1.7], ammo: [-.13, -.016, -1.4, .06, 2.4], sight: [-.07, .04, -.95, .28, 2.3], muzzle: [-.22, 0, -1, .12, 2], barrel: [-.15, .005, -.85, .16, 2.3], grip: [-.04, -.07, -1.2, .06, 2.1], mag: [-.04, -.12, -1.1, .04, 2], paint: [-.07, -.02, -1.2, .2, 1.9] },
  deagle: { laser: [-.17, -.035, -1, .1, 2.2], stock: [.1, -.07, -.95, .2, 1.7], ammo: [-.13, -.016, -1.4, .06, 2.3], sight: [-.13, .045, -.95, .28, 2.2], muzzle: [-.27, 0, -1, .12, 2.1], barrel: [-.2, .005, -.85, .16, 2], grip: [-.04, -.07, -1.2, .06, 2], mag: [-.04, -.11, -1.1, .04, 2], paint: [-.08, -.02, -1.2, .2, 1.8] },
};
/** The way each part comes in before it snaps home. */
const FROM = { sight: [0, .11, 0], muzzle: [0, 0, -.16], barrel: [0, 0, -.13], grip: [0, -.11, 0], mag: [0, -.17, .02], laser: [0, .1, 0], stock: [0, 0, .15], ammo: [-.12, 0, 0] };

/** g: what this needs from the game. See the call in app.js. */
export function makeArmoury(g) {
  const { opts, scene, cam, snd } = g, a = { on: false, pick: null, from: 'home' };
  const view = { z: 0, y: 0, yaw: -1.4, pitch: .1, d: 1, sx: 0, sy: 0, vy: 0, to: null, free: false, held: false, shake: 0 };
  let t = 0, snap = null, flash = 0, size = null;
  const has = () => opts.kit[opts.gun] || {}, count = (id = opts.gun) => SLOTS.filter(k => opts.kit[id]?.[k]).length, price = () => PRICES[Math.min(PRICES.length - 1, count())];
  const kills = (id = opts.gun) => opts.kills[id] || 0, spot = k => SPOT[opts.gun][k] || NEAR[k];

  // Behind the gun: a dark store room, out of focus, with lamps, racks and drifting haze. One flat picture that covers the screen.
  const back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 2 }, uP: { value: new T.Vector2() }, uF: { value: 0 } },
    vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `uniform float uT, uA, uF; uniform vec2 uP; varying vec2 q;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float bar(float x, float w, float s){ return smoothstep(w + s, w - s, abs(x)); }
      void main(){
        vec2 p = vec2(q.x * uA, q.y), b = p + uP;
        vec3 c = mix(vec3(.0025, .004, .0055), vec3(.007, .012, .015), smoothstep(-1., .9, q.y));
        // Racks: dark uprights and shelves against a faint glow
        float cell = fract(b.x * .8 + .5) - .5, rack = bar(cell, .035, .03) + bar(fract(b.y * 1.6 + .2) - .5, .03, .03) * .7;
        float glow = exp(-dot(b * vec2(.55, .9), b * vec2(.55, .9)) * 1.3); c += vec3(.019, .036, .044) * glow * (1. - min(1., rack) * .75);
        // Lamps overhead, and the shafts under them
        for (int i = 0; i < 3; i++) { float x = (float(i) - 1.) * 1.25; vec2 l = vec2(b.x - x, q.y - .98); c += vec3(1., .66, .34) * .4 * exp(-dot(l * vec2(5., 11.), l * vec2(5., 11.)));
          float w = .1 + (1. - q.y) * .33, s = smoothstep(w, 0., abs(b.x - x - (1. - q.y) * .1 * (float(i) - 1.))); c += vec3(1., .72, .44) * s * .05 * smoothstep(-1.1, 1., q.y) * (.55 + .7 * n(vec2(b.x * 3., q.y * 2. - uT * .12) + float(i) * 7.)); }
        float haze = n(b * 1.6 + vec2(uT * .05, uT * .02)) * .6 + n(b * 3.7 - vec2(uT * .07, 0.)) * .4; c += vec3(.011, .017, .021) * haze * smoothstep(.5, -1., q.y);
        c += vec3(1., .7, .4) * uF * exp(-dot(p, p) * 1.1) * .5;
        c *= 1. - .45 * dot(q * .75, q * .75); c += (h(gl_FragCoord.xy) - .5) * .006;
        gl_FragColor = vec4(max(c, 0.), 1.);\n#include <colorspace_fragment>\n }` })); back.frustumCulled = false; back.renderOrder = -20;
  // Dust in the light, and the sparks when a part goes home. Both move by themselves in the shader.
  const dots = (n, make, vert, frag, uni) => { const q = new T.BufferGeometry(), s = new Float32Array(n * 3), e = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const [p, d] = make(); s.set(p, i * 3); e.set(d, i * 3); } q.setAttribute('position', new T.BufferAttribute(s, 3)); q.setAttribute('extra', new T.BufferAttribute(e, 3)); const m = new T.Points(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uH: { value: 400 }, ...uni }, vertexShader: vert, fragmentShader: frag })); m.frustumCulled = false; m.renderOrder = 6; return m; };
  const round = 'varying float a; varying vec3 col; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = 1. - dot(q, q); if (r <= 0.) discard; gl_FragColor = vec4(col * r * r * a, 1.);\n#include <colorspace_fragment>\n }';
  const dust = dots(80, () => [[R(-.8, .8), R(-.45, .55), R(-1, .6)], [R(.4, 1), R(0, 6.28), R(.6, 1.6)]], 'attribute vec3 extra; uniform float uT, uH; varying float a; varying vec3 col; void main(){ vec3 p = position + vec3(sin(uT * .13 * extra.x + extra.y) * .1, mod(uT * .012 * extra.x + position.y + .45, 1.) - .45 - position.y, cos(uT * .1 * extra.x + extra.y) * .1); a = (.35 + .65 * sin(uT * .7 * extra.x + extra.y)) * .5; col = vec3(1., .82, .6); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uH * .0034 * extra.z / max(.1, -v.z), 1., 9.); }', round);
  const sparks = dots(70, () => { const d = new T.Vector3(R(-1, 1), R(-.6, 1.2), R(-1, 1)).normalize().multiplyScalar(R(.25, 1.25)); return [d.toArray(), [R(.35, .95), R(.5, 1.4), 0]]; }, 'attribute vec3 extra; uniform float uT, uH; uniform vec3 uO; varying float a; varying vec3 col; void main(){ float k = uT / extra.x; vec3 p = uO + position * (1. - exp(-uT * 3.4)) * .3 - vec3(0., uT * uT * .55, 0.); a = k > 1. ? 0. : (1. - k) * 2.2; col = mix(vec3(1., .85, .6), vec3(1., .32, .06), k); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uH * .006 * extra.y * (1. - k * .6) / max(.1, -v.z), 1., 14.); }', round, { uO: { value: new T.Vector3() } });
  const set = new T.Group(); set.add(back, dust, sparks); set.visible = false; scene.add(set); sparks.material.uniforms.uT.value = 9;

  /* ---------- where the camera stands ---------- */
  const area = () => { const [W, H] = g.size(), wide = W / H > 1.15; return { W, H, wide, side: wide ? $('part').offsetWidth + 24 : 0, low: wide ? 0 : H * .5 }; };
  function measure() {
    let z0 = 9, z1 = -9, y0 = 9, y1 = -9; const m = g.model(), see = (o, by) => { if (!o.visible || !o.geometry || o.material.transparent) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; z0 = Math.min(z0, b.min.z + by[2]); z1 = Math.max(z1, b.max.z + by[2]); y0 = Math.min(y0, b.min.y + by[1]); y1 = Math.max(y1, b.max.y + by[1]); };
    m.gun.children.forEach(o => see(o, [0, 0, 0])); for (const k in m.v) if (k !== 'bolt') m.v[k].forEach(o => { o.geometry.boundingBox = null; see(o, [0, 0, 0]); });
    size = { z: (z0 + z1) / 2, y: (y0 + y1) / 2, l: z1 - z0, h: y1 - y0 };
  }
  function target() {
    const { W, H, wide, side, low } = area(); if (!size) measure();
    if (!a.pick) { const room = (W - side) * (wide ? .8 : .92), tall = wide ? H * .43 : H * .26, d = Math.max(size.l * H / (.728 * room), size.h * H / (.728 * tall)); return { z: size.z, y: size.y, yaw: -1.36, pitch: .1, d: Math.max(.6, d), sx: side / 2, sy: wide ? -H * .07 : H * .23 }; }
    const s = spot(a.pick); return { z: s[0], y: s[1], yaw: s[2], pitch: s[3], d: (wide ? .95 : 1.35) / s[4], sx: side / 2, sy: wide ? -H * .07 : low / 2 - 10 };
  }
  const aim = () => { view.to = target(); view.free = false; view.vy = 0; };

  /* ---------- the cards and panel ---------- */
  const icon = (k, id = opts.gun) => `background-position:${SLOTS.indexOf(k) * 100 / (SLOTS.length - 1)}% ${Object.keys(GUNS).indexOf(id) * 100 / (Object.keys(GUNS).length - 1)}%`;
  function guns() {
    $('guns').innerHTML = Object.entries(GUNS).map(([k, q], i) => `<button type="button" data-gun="${k}" aria-pressed="${k === opts.gun}" aria-label="${q.name}, ${count(k)} of ${SLOTS.length} parts"><i class="gunPic" style="${picAt(k)}"></i><span>${q.name}</span><em>${SLOTS.map(s => `<u class="${opts.kit[k]?.[s] ? 'on' : ''}"></u>`).join('')}</em></button>`).join('');
    $('guns').querySelectorAll('button').forEach(b => { b.onclick = () => { if (b.dataset.gun !== opts.gun) take(b.dataset.gun); else pick(null); }; }); $('guns').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function cards() {
    const mine = has(), cost = price(), P = GUNS[opts.gun].parts;
    $('slots').innerHTML = CARDS.map(k => { const paint = k === 'paint', on = paint ? opts.paint[opts.gun] > 0 : !!mine[k], can = !paint && !on && opts.scrap >= cost, fresh = paint && FINISHES.some((f, i) => i && kills() >= f.at && !(opts.seen[opts.gun] >= i));
      return `<button type="button" data-part="${k}" class="card ${on ? 'has' : ''} ${can || fresh ? 'can' : ''}" aria-pressed="${k === a.pick}"><b>${ODD[opts.gun]?.[k] || NAMES[k]}</b>${paint ? `<i class="swatch f${opts.paint[opts.gun] || 0}"></i>` : `<i class="pic" style="${icon(k)}"></i>`}<small>${paint ? (fresh ? 'New' : FINISHES[opts.paint[opts.gun] || 0].name) : on ? P[k].name : can ? 'Ready to fit' : `${num(cost)} scrap`}</small></button>`; }).join('');
    $('slots').querySelectorAll('button').forEach(b => { b.onclick = () => pick(a.pick === b.dataset.part ? null : b.dataset.part); });
    $('leads').innerHTML = CARDS.map(k => `<g data-lead="${k}"><path/><circle r="3.5"/><circle r="8" class="ring"/></g>`).join(''); $('benchScrap').innerHTML = `${num(opts.scrap)}<small> scrap</small>`;
  }
  const kick = q => (q.rise + q.drift) * Math.sqrt(q.rpm / 650) * Math.sqrt(7 / q.recover), pct = v => clamp(v, 0, 1) * 100;
  const BARS = [['Damage', q => Math.sqrt(q.damage * q.pellets / 210), q => num(q.damage * q.pellets)], ['Range', q => Math.sqrt(q.near / 38), q => `${num(q.near)} m`], ['Fire rate', q => Math.sqrt(q.rpm / 850), q => num(q.rpm)], ['Raise', q => 170 / q.raise, q => `${num(q.raise)} ms`], ['Control', q => 1 / (1 + kick(q) * .62), q => num(100 / (1 + kick(q) * .62))], ['Hip fire', q => 1 / (1 + (q.spread + q.cone) * .3), q => num(100 / (1 + (q.spread + q.cone) * .3))], ['Rounds', q => Math.sqrt(q.mag / 52), q => num(q.mag)]];
  function bars(now, then) {
    $('bars').innerHTML = BARS.map(([n, f, s]) => { const p = pct(f(now)), q = pct(f(then)), up = q > p + .2; return `<div class="${up ? 'up' : ''}"><span>${n}</span><i><b style="width:${p}%"></b><u style="left:${p}%;width:${Math.max(0, q - p)}%"></u></i><em>${s(then)}</em></div>`; }).join('');
  }
  function panel() {
    const mine = has(), k = a.pick, G = GUNS[opts.gun], now = fit(g.tune, mine, opts.gun), box = $('part'), b = $('fitPart'); box.dataset.kind = k === 'paint' ? 'paint' : k ? 'part' : 'gun'; $('takeOff').hidden = true; $('paints').hidden = k !== 'paint'; $('bars').hidden = k === 'paint'; b.className = ''; b.hidden = false;
    if (!k) {
      const n = count(), next = FINISHES.find(f => f.at > kills()); $('partTag').textContent = G.kind; $('partName').textContent = G.name; $('partDoes').innerHTML = `<li>${G.note}</li>`; bars(now, now); b.disabled = false; b.textContent = 'Try it out'; b.className = 'try';
      $('partFoot').textContent = `${n} of ${SLOTS.length} parts. ${num(kills())} ${kills() === 1 ? 'kill' : 'kills'}${next ? `, ${next.at - kills()} more for ${next.name}` : ', every finish earned'}`;
    } else if (k === 'paint') {
      $('partTag').textContent = 'Finish'; const w = a.paint, F = FINISHES[w], own = kills() >= F.at; $('partName').textContent = F.name; $('partDoes').innerHTML = `<li>${w ? own ? 'Earned with this gun' : `${num(kills())} of ${F.at} kills with this gun` : 'As it left the factory'}</li>`;
      $('paints').innerHTML = FINISHES.map((f, i) => `<button type="button" data-paint="${i}" aria-pressed="${i === w}" aria-label="${f.name}" class="swatch f${i} ${kills() < f.at ? 'locked' : ''} ${i === (opts.paint[opts.gun] || 0) ? 'worn' : ''}">${kills() < f.at ? `<small>${f.at}</small>` : ''}</button>`).join(''); $('paints').querySelectorAll('button').forEach(q => { q.onclick = () => { a.paint = +q.dataset.paint; g.model().paint(a.paint); snd.play('raise', { gain: .5 }); panel(); }; });
      const on = w === (opts.paint[opts.gun] || 0); b.disabled = on || !own; b.textContent = on ? 'In use' : own ? 'Use this finish' : `Locked: ${F.at - kills()} more kills`; $('partFoot').textContent = 'Kills in timed runs and duels count.';
    } else {
      const P = G.parts[k], on = !!mine[k], cost = price(); $('partTag').textContent = ODD[opts.gun]?.[k] || NAMES[k]; $('partName').textContent = P.name; $('partDoes').innerHTML = P.does.map(q => `<li>${q}</li>`).join('');
      const bare = { ...mine }; delete bare[k]; bars(fit(g.tune, bare, opts.gun), fit(g.tune, { ...mine, [k]: true }, opts.gun));
      b.disabled = on || opts.scrap < cost; b.innerHTML = on ? 'Fitted' : opts.scrap >= cost ? `Fit for ${num(cost)} scrap` : `Needs ${num(cost - opts.scrap)} more scrap`; if (!on && opts.scrap < cost) b.style.setProperty('--p', `${opts.scrap / cost * 100}%`); else b.style.removeProperty('--p'); $('takeOff').hidden = !on; b.hidden = on; if (on) $('partTag').textContent += ', fitted'; $('partFoot').textContent = on || opts.scrap >= cost ? '' : 'Every point in a timed run is a scrap.';
    }
  }
  /** Takes a closer look at one part (or the finish), or steps back to see the whole gun. */
  function pick(k, quiet) {
    if (a.pick === 'paint' && k !== 'paint') g.model().paint(opts.paint[opts.gun] || 0); a.pick = k; const m = g.model(), mine = has(); settle(); m.dress(k && k !== 'paint' ? { ...mine, [k]: true } : mine); if (k === 'paint') { a.paint = opts.paint[opts.gun] || 0; const open = FINISHES.filter(f => kills() >= f.at).length - 1; if (!(opts.seen[opts.gun] >= open)) { opts.seen[opts.gun] = open; g.save(); cards(); } }
    document.body.classList.toggle('close-up', !!k); $('slots').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.part === k)); $('leads').querySelectorAll('g').forEach(q => q.classList.toggle('picked', q.dataset.lead === k)); if (!k) measure(); panel(); aim();
    if (k && k !== 'paint' && !mine[k]) snap = { k, t: 0, v: 0, d: .55, soft: true }; if (!quiet) snd.play('raise', { gain: .7, pitch: .1 });
  }
  function settle() { snap = null; const v = g.model().v; for (const k of SLOTS) v[k].forEach(m => m.position.set(0, 0, 0)); }
  const works = () => { const D = g.model().D; return `${opts.gun}.${D.pump ? 'pumpFwd' : D.id === 'k98' ? 'boltFwd' : D.id === 'mp5' ? 'slap' : D.cup ? 'slide' : 'bolt'}`; };
  /** Swaps guns: the camera starts at the muzzle and swings out. */
  function take(id) {
    snd.wake(); if (a.pick) document.body.classList.remove('close-up'); settle(); g.arms(id); a.pick = null; size = null; guns(); cards(); pick(null, true); snd.play(works(), { gain: .75 }); snd.play('thud', { gain: .8, echo: .3 }); sweep();
  }
  function sweep() { if (CALM) return; Object.assign(view, { d: view.to.d * .42, yaw: -2.75, pitch: .05, z: g.model().tip + .12, y: 0, sy: view.to.sy, slow: 1 }); const e = $('part'); e.getAnimations().forEach(q => q.cancel()); e.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 160, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); [...$('slots').children].forEach((q, i) => q.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 420 + i * 55, fill: 'backwards', easing: 'ease-out' })); $('leads').animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 1100 }); }
  function act() {
    snd.wake(); const k = a.pick; if (!k) { close(true); g.tryOut(); return; }
    if (k === 'paint') { if (kills() < FINISHES[a.paint].at) return; opts.paint[opts.gun] = a.paint; g.save(); snd.play('thud', { gain: .9, echo: .3 }); snd.play(works(), { gain: .6 }); flash = .8; view.vy = CALM ? 0 : 3.2; cards(); panel(); return; }
    if (has()[k] || opts.scrap < price()) return; opts.scrap -= price(); opts.kit[opts.gun] = { ...has(), [k]: true }; g.save(); g.refresh(); g.model().dress(has()); guns(); cards(); panel(); document.querySelector(`[data-part=${k}]`).setAttribute('aria-pressed', true); $('leads').querySelector(`[data-lead=${k}]`).classList.add('picked');
    snap = { k, t: 0, v: 0, d: 1, home: true }; snd.play('raise', { gain: .8 });
    if (count() === SLOTS.length) setTimeout(() => { if (a.on) { snd.play('earned', { gain: .8 }); $('partFoot').textContent = `${GUNS[opts.gun].name} complete: every part fitted.`; } }, 520);
  }
  function takeOff() { const p = { ...has() }; delete p[a.pick]; opts.kit[opts.gun] = p; opts.scrap += PRICES[count()]; g.save(); g.refresh(); snd.play(`${opts.gun}.out`, { gain: .6 }); snd.play('raise', { gain: .5 }); guns(); cards(); pick(a.pick, true); }
  function open(from) { a.from = from; a.on = true; set.visible = true; document.body.classList.remove('close-up'); snd.wake(); snd.setVolume(opts.volume); a.pick = null; size = null; g.show('bench'); guns(); cards(); pick(null, true); snd.play('thud', { gain: .7, echo: .4 }); sweep(); }
  function close(going) { if (!a.on) return; settle(); a.on = false; set.visible = false; const m = g.model(); m.paint(opts.paint[opts.gun] || 0); m.dress(g.fitted()); m.left.visible = m.right.visible = true; g.left(going ? null : a.from); }
  /** One step back: from a part to the gun, from the gun to the menu. */
  a.back = () => { if (a.pick) pick(null); else close(); };

  const hold = new T.Vector3(), p2 = new T.Vector3();
  function leads(W, H) {
    
    for (const e of $('leads').children) {
      const k = e.dataset.lead, s = spot(k); p2.set(-.012, k === 'paint' ? -.02 : s[1], k === 'paint' ? size.z + size.l * .32 : k === 'muzzle' ? g.model().tip + .035 : s[0]); if (k === 'grip' && opts.gun === 'k98') p2.x = .02; p2.project(cam); const x = (p2.x + 1) / 2 * W, y = (1 - p2.y) / 2 * H, c = $('slots').querySelector(`[data-part=${k}]`).getBoundingClientRect(), up = c.top + c.height / 2 < y, cx = c.left + c.width / 2, cy = up ? c.bottom : c.top, mid = cy + (up ? 1 : -1) * 12;
      const show = p2.z < 1 && (up ? y > mid : y < mid); e.style.display = show ? '' : 'none'; if (!show) continue; e.children[0].setAttribute('d', `M${cx.toFixed(1)} ${cy.toFixed(1)}V${mid.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`); for (const i of [1, 2]) { e.children[i].setAttribute('cx', x.toFixed(1)); e.children[i].setAttribute('cy', y.toFixed(1)); }
    }
  }
  a.draw = dt => {
    t += dt; const [W, H] = g.size(), m = g.model(), v = view, r = g.renderer; if (v.to.W !== W || v.to.H !== H) { aim(); Object.assign(v.to, { W, H }); }
    const o = v.to, slow = v.slow > 0 ? 2.6 : 5; if (v.slow > 0) v.slow -= dt; const k = 1 - Math.exp(-dt * slow); for (const q of ['z', 'y', 'd', 'sx', 'sy']) v[q] = lerp(v[q], o[q], k);
    if (!v.free) { v.yaw += Math.atan2(Math.sin(o.yaw - v.yaw), Math.cos(o.yaw - v.yaw)) * k; v.pitch = lerp(v.pitch, o.pitch, k); } v.yaw += v.vy * dt; v.vy *= Math.exp(-dt * 2.6);
    // The part slides in and stops dead. Fitting it for good adds the jolt, the sparks and the noise.
    if (snap) { snap.v += (snap.soft ? 5 : 16) * dt; snap.d -= snap.v * dt; if (snap.d <= 0) { const f = snap; settle(); if (f.home) { const s = spot(f.k); flash = 1; v.shake = 1; sparks.material.uniforms.uT.value = 0; sparks.material.uniforms.uO.value.set(-.02, s[1], s[0]); snd.play('thud', { gain: 1, echo: .35 }); snd.play('l85.bolt', { gain: .8 }); snd.play('metal', { gain: .35 }); navigator.vibrate?.(28); if (!CALM) v.vy = f.k === 'grip' && opts.gun === 'k98' ? .4 : -.5; } } else { const e = FROM[snap.k]; m.v[snap.k].forEach(q => q.position.set(e[0] * snap.d, e[1] * snap.d, e[2] * snap.d)); } }
    flash *= Math.exp(-dt * 5); v.shake *= Math.exp(-dt * 11); sparks.material.uniforms.uT.value += dt; dust.material.uniforms.uT.value = t; const calm = CALM ? 0 : 1, sway = v.held || v.free ? 0 : calm;
    m.root.position.set(0, 0, 0); m.root.rotation.set(0, 0, 0); m.mag.position.set(0, 0, 0); m.mag.rotation.x = 0; m.mag.visible = m.root.visible = true; m.hold.visible = m.left.visible = m.right.visible = m.item.visible = false; m.beam.visible = m.v.laser[0].visible; if (m.D.bolt) { m.bolt.position.set(...m.D.boltAt); m.bolt.rotation.z = 0; } m.dot.material.opacity = 0; g.fx().flash.visible = false; set.visible = true;
    const yaw = v.yaw + Math.sin(t * .42) * .055 * sway, pitch = v.pitch + Math.sin(t * .31 + 1) * .022 * sway, cy = Math.cos(pitch), c = hold.set(0, v.y, v.z), j = v.shake * .006 * calm; cam.position.set(Math.sin(yaw) * cy * v.d + R(-j, j), Math.sin(pitch) * v.d + R(-j, j), Math.cos(yaw) * cy * v.d + R(-j, j)).add(c); cam.fov = 40; cam.aspect = W / H; cam.lookAt(c); cam.setViewOffset(W, H, v.sx, v.sy, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const u = back.material.uniforms; u.uT.value = t; u.uA.value = W / H; u.uP.value.set((yaw + 1.36) * .55 + v.sx / H, -pitch * .5 - v.y); u.uF.value = flash; dust.material.uniforms.uH.value = sparks.material.uniforms.uH.value = H * r.getPixelRatio();
    // A warm lamp above and in front, a hard cold edge from behind, and an amber kick from below.
    const { key, cool, low } = g.lights(); key.position.set(-1.1, 1.35, -.55); key.intensity = 4.4 + flash * 5; cool.position.set(1.5, .9, .5); cool.intensity = 5.5; low.position.set(-.35, -.42, v.z + .2); low.intensity = .9 + flash * 3; scene.environmentIntensity = 1.25;
    r.setClearColor(0, 1); r.clear(); r.render(scene, cam); leads(W, H); cam.clearViewOffset(); cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0);
  };
  /** Draws once while loading, so the first visit doesn't stutter. */
  a.warm = on => { set.visible = on; };
  Object.assign(a, { lights: g.lights, open, close, pick, take, view, has, line: () => { const n = count(), name = GUNS[opts.gun].name; return n === SLOTS.length ? `${name}: every part fitted` : opts.scrap >= price() ? `${name}: you can fit a new part` : `${name}: ${num(opts.scrap)} of ${num(price())} scrap for a part`; } });
  $('fitPart').onclick = act; $('takeOff').onclick = takeOff; $('leaveBench').onclick = a.back;
  let last = null, moved = 0; const el = $('view'); el.addEventListener('pointerdown', e => { if (!a.on) return; last = [e.clientX, e.clientY]; moved = 0; view.held = true; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!a.on || !last) return; const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) view.free = true; view.yaw -= dx * .008; view.pitch = clamp(view.pitch + dy * .006, -.6, 1.2); view.vy = -dx * .12; last = [e.clientX, e.clientY]; });
  const up = () => { if (a.on && last && moved < 6 && a.pick) pick(null); last = null; view.held = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { last = null; view.held = false; });
  return a;
}
