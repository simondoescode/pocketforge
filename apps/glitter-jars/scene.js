// Everything around the jars: the night behind them, the shelves under them, and the twinkles on top. The night is painted once for each size
// and theme, and the twinkles only turn, grow and fade, so none of it costs a slow tablet much.
const S = 'http://www.w3.org/2000/svg', rnd = Math.random;
// Every wave has its own night. All stay dark, because the glitter has to be the brightest thing on the screen.
export const NIGHTS = [
  { name: 'Dusk', sky: ['#1d1a45', '#3a2760', '#5a3360'], glow: ['#6a5cff', '#ff6fb5'], shelf: ['#8d5877', '#4d2b4e'] },
  { name: 'Deep sea', sky: ['#0f1b40', '#14335c', '#1a4a60'], glow: ['#3f7bff', '#2fe0d0'], shelf: ['#4c7f95', '#1d3d5c'] },
  { name: 'Northern lights', sky: ['#121a3a', '#193a4f', '#2f2f62'], glow: ['#39e6a0', '#8a6bff'], shelf: ['#5b7f8a', '#28405a'] },
  { name: 'Ember', sky: ['#231638', '#451f44', '#5c2b40'], glow: ['#b455ff', '#ffa14a'], shelf: ['#a2685a', '#57293f'] }
];
export function createScene(sky, set, sheet) {
  let now = '', night = NIGHTS[0], spots = () => null;
  const shade = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
  function paint(n = 0) {
    night = NIGHTS[n % NIGHTS.length]; const w = innerWidth, h = innerHeight, key = [n % NIGHTS.length, w, h].join(); if (key === now) return; now = key;
    sky.width = w; sky.height = h; const g = sky.getContext('2d'), big = Math.max(w, h); let seed = 11; const look = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const down = g.createLinearGradient(0, 0, 0, h); night.sky.forEach((c, i) => down.addColorStop(i / 2, c)); g.fillStyle = down; g.fillRect(0, 0, w, h);
    const light = (x, y, r, c, a) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, shade(c, a)); d.addColorStop(.5, shade(c, a * .35)); d.addColorStop(1, shade(c, 0)); g.fillStyle = d; g.fillRect(0, 0, w, h); };
    light(w * .12, h * .16, big * .55, night.glow[0], .34); light(w * .95, h * .80, big * .55, night.glow[1], .22);
    // Far away lights out of focus, then stars.
    for (let i = 0; i < 22; i++) { const x = look() * w, y = look() * h * .8, r = 8 + look() ** 2 * 46, c = night.glow[i % 2], a = .05 + look() * .08, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, shade(c, a * .7)); d.addColorStop(.8, shade(c, a)); d.addColorStop(1, shade(c, 0)); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${.12 + look() * .45})`; const r = .5 + look() * .9; g.beginPath(); g.arc(look() * w, look() ** 1.4 * h * .8, r, 0, 7); g.fill(); }
    const edge = g.createRadialGradient(w / 2, h * .48, big * .3, w / 2, h * .48, big * .78); edge.addColorStop(0, '#0a071c00'); edge.addColorStop(1, '#0a071c99'); g.fillStyle = edge; g.fillRect(0, 0, w, h);
    document.documentElement.style.setProperty('--sky', night.sky[0]); document.querySelector('meta[name=theme-color]')?.setAttribute('content', night.sky[0]);
  }
  // rows are [left, top, width]. halo is a soft light behind the vault: [x, y, size].
  function shelves(rows, halo) {
    set.replaceChildren(...rows.map(([x, y, w]) => { const e = document.createElement('i'); e.className = 'ledge'; e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;--a:${night.shelf[0]};--b:${night.shelf[1]}`; return e; }));
    if (halo) { const e = document.createElement('i'), [x, y, r] = halo; e.className = 'halo'; e.style.cssText = `left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px;--c:${night.glow[1]};--d:${night.glow[0]}`; set.prepend(e); }
  }

  // ---- twinkles ----
  function star() {
    const e = document.createElementNS(S, 'svg'), p = document.createElementNS(S, 'path'); e.setAttribute('viewBox', '-12 -12 24 24');
    p.setAttribute('d', 'M0-12C.7-2.600 2.600-.7 12 0 2.600.7.7 2.600 0 12-.7 2.600-2.600.7-12 0-2.600-.7-.7-2.600 0-12Z'); e.append(p); return e;
  }
  function put(e) {
    const p = spots(); if (!p) { e.style.visibility = 'hidden'; return; }
    e.style.cssText = `visibility:visible;left:${p.x}px;top:${p.y}px;width:${p.s}px;height:${p.s}px;margin:${-p.s / 2}px;animation-duration:${(p.quick ? 1.1 : 1.8) + rnd() * 1.6}s`;
  }
  const all = Array.from({ length: 16 }, (_, i) => { const e = star(); e.classList.add('tw'); e.style.visibility = 'hidden'; e.style.animationDelay = i * .23 + 's'; e.addEventListener('animationiteration', () => put(e)); sheet.append(e); return e; });
  const scatter = where => { spots = where; all.forEach(e => put(e)); all.forEach(e => { e.style.animationDelay = -rnd() * 2 + 's'; }); };
  // A pop of stars, for a finished jar or a cleared board.
  function burst(x, y, n = 9, far = 60) {
    for (let i = 0; i < n; i++) {
      const e = star(), a = (i + rnd() * .7) / n * 6.283, d = far * (.55 + rnd() * .6), size = 10 + rnd() * 16; e.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`; sheet.append(e);
      e.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d * .8}px,${Math.sin(a) * d * .8}px) scale(1.1) rotate(60deg)`, opacity: 1, offset: .45 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 14}px) scale(0) rotate(120deg)`, opacity: 0 }], { duration: 650 + rnd() * 450, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => e.remove();
    }
  }
  // They rest when nobody has touched the screen for a while, to save the battery.
  let timer = 0; const doze = () => { document.body.classList.remove('doze'); clearTimeout(timer); timer = setTimeout(() => document.body.classList.add('doze'), 60000); };
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, doze, { passive: true, capture: true })); document.addEventListener('visibilitychange', doze); doze();
  return { paint, shelves, scatter, burst };
}
// Glitter for the title, painted once.
export function glitterTile(size = 160) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  for (let i = 0; i < 900; i++) { const b = rnd(); g.fillStyle = b > .82 ? `rgba(255,255,255,${.6 + rnd() * .4})` : b > .4 ? `rgba(255,255,255,${rnd() * .3})` : `rgba(60,0,60,${rnd() * .22})`; g.save(); g.translate(rnd() * size, rnd() * size); g.rotate(rnd() * 3); const r = 1.5 + rnd() * 3; g.fillRect(-r / 2, -r / 2, r, r * .8); g.restore(); }
  return `url(${c.toDataURL()})`;
}
