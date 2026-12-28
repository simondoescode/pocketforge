// Frog Bus: count friends on, see how many there are, and tell which bus has more.
import * as k from '../kit.js';
import { NUM, big } from '../kit.js';
const { box, circ } = k.shapes, ALL = ['bramble', 'grumbold', 'drizzle', 'lint', 'blink', 'tatters'];
const some = n => `${NUM[n]} ${n === 1 ? 'friend' : 'friends'}`, g = {};

const put = n => `Put ${some(n)} on the bus, then press the green button.`, that = n => n ? `That's ${NUM[n]}.` : 'Nobody is on the bus yet.';
const many = n => `We need ${NUM[n]}. That's too many. Tap a friend to hop off.`, few = n => `We need ${NUM[n]}. We need more friends.`;
const total = n => `${big(NUM[n])}! ${big(some(n))} on the bus.`;
const count = async (bus, n) => { for (let i = 0; i < n; i++) { bus.lit = i; k.play.drop(i); await k.say(big(NUM[i + 1]) + '.', 0.05); } bus.lit = -1; };
const newBus = (list = []) => ({ x: -1.4, seats: list, lit: -1, bump: 0 });
const arrive = async b => { k.play.engine(); await k.move(b, { x: 0 }, 1.3, k.ease); }, leave = async b => { k.play.horn(); await k.move(b, { x: 1.7 }, 1.2, u => u * u); };

function drawBus(b, x, y, s, tap) {
  k.at(x + b.x * k.W, y, s, c => {
    k.shadow(0, 96, 190); const hop = Math.abs(Math.sin(k.time * 9)) * (b.x ? 2 : 0.6); c.translate(0, -hop);
    k.paper(c, '#e4574a', box(-196, -92, 392, 172, 26), { shadow: 5 }); k.paper(c, '#fff3d8', box(-196, 14, 392, 16, 2), { shadow: 0, edge: 0 });
    k.paper(c, '#bfe6f5', box(104, -76, 82, 82, 14), { shadow: 0 }); c.save(); c.beginPath(); c.roundRect(104, -76, 82, 82, 14); c.clip(); k.at(145, 27, 0.43, () => k.frog(0, 0, 1, { happy: b.x > 0.02, look: 0.8 })); c.restore();
    for (let i = 0; i < 5; i++) {
      const X = -162 + i * 58; k.paper(c, i === b.lit ? '#fff0a0' : '#d6f0fa', box(X - 26, -78, 52, 78, 12), { shadow: 0 });
      if (b.seats[i]) { c.save(); c.beginPath(); c.roundRect(X - 26, -78, 52, 78, 12); c.clip(); k.friend(b.seats[i], X, -26, 0.3 * (i === b.lit ? 1.12 : 1), { key: 'bus' + i + b.seats[i], feet: false, happy: i === b.lit || b.x > 0.02, arms: false }); c.restore(); }
      else { k.paper(c, '#a8432f', box(X - 17, -30, 34, 32, 8), { shadow: 0 }); }
    }
    if (b.blind) for (let i = 0; i < 5; i++) k.paper(c, '#f0c860', box(-188 + i * 58, -78, 52, 78 * b.blind, 8), { shadow: 1 });
    for (const X of [-120, 122]) { k.paper(c, '#4a3a55', circ(X, 80, 32)); c.save(); c.translate(X, 80); c.rotate(b.x * 14); k.paper(c, '#ffd27a', circ(0, 0, 20), { shadow: 0 }); c.strokeStyle = '#a8432f'; c.lineWidth = 4; c.beginPath(); for (let a = 0; a < 12; a += 0.3) c.lineTo(Math.cos(a) * a * 1.4, Math.sin(a) * a * 1.4); c.stroke(); c.restore(); }
  });
  if (tap) b.seats.forEach((id, i) => k.hit(x + (-162 + i * 58) * s, y - 38 * s, 34 * s, () => tap(i), 'seat' + i));
}
// A numeral with its dots, so the sign can be read either way.
export function sign(n, r) {
  k.text(String(n), 0, -r * 0.16, r * 1.15, '#4a2a50'); for (let i = 0; i < n; i++) { k.c.fillStyle = '#e4574a'; k.c.beginPath(); k.c.arc((i - (n - 1) / 2) * r * 0.3, r * 0.58, r * 0.11, 0, k.TAU); k.c.fill(); }
}
const busSpot = () => { const s = k.stage; return { x: s.x + s.w / 2, y: s.y + s.h * 0.62, s: Math.min(s.w / 420, s.h / 330) }; };

async function putOn(level) {
  const n = level < 2 ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 4), b = newBus(); let clean = true;
  Object.assign(g, { kind: 'put', n, bus: b, wait: k.shuffle(ALL) }); await arrive(b);
  const hop = id => { if (!k.isAsking()) return; if (b.seats.length >= 5) return k.play.wiggle(); g.wait[g.wait.indexOf(id)] = null; b.seats.push(id); k.play.drop(b.seats.length - 1); k.say(big(NUM[b.seats.length]) + '.'); };
  g.hop = hop; g.off = i => { if (!k.isAsking()) return; const [id] = b.seats.splice(i, 1); g.wait[g.wait.indexOf(null)] = id; k.play.plop(); };
  let q = put(n);
  for (;;) {
    await k.ask(q, { help: !clean, hint: () => { if (b.seats.length < n) { const i = g.wait.findIndex(Boolean); return k.slot(i, 6); } const p = busSpot(); return b.seats.length > n ? { x: p.x + (-162 + (b.seats.length - 1) * 58) * p.s, y: p.y - 38 * p.s } : goSpot(); } });
    const m = b.seats.length; await k.say(m ? 'Let\'s count.' : that(0)); await count(b, m);
    if (m === n) break;
    clean = false; if (m) await k.say(that(m)); q = m > n ? many(n) : few(n);
  }
  k.play.cheer(); k.confetti(); await k.say(total(n)); await leave(b); return clean;
}
const goSpot = () => ({ x: k.stage.x + k.stage.w - 50 * k.z, y: k.stage.y + k.stage.h - 42 * k.z });

async function howMany(level) {
  const n = level < 2 ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 4), b = newBus(k.shuffle(ALL).slice(0, n)); let clean = true;
  const low = k.clamp(n - 1 - Math.floor(Math.random() * 2), 1, 3); Object.assign(g, { kind: 'many', n, bus: b, opts: [low, low + 1, low + 2].filter(x => x <= 5), no: [] }); b.blind = 0;
  await arrive(b); let q = 'How many friends are on the bus?';
  for (;;) {
    const v = await k.ask(q, { help: !clean, hint: () => k.slot(g.opts.indexOf(n), g.opts.length) }); 
    if (v !== n) { clean = false; g.no.push(v); k.play.wiggle(); await k.say(`That's the number ${NUM[v]}. Let's count the friends.`); await count(b, n); q = `${big(NUM[n])}. Can you find the number ${NUM[n]}?`; continue; }
    k.play.ding(); await count(b, n); break;
  }
  k.confetti(); await k.say(total(n)); await leave(b); return clean;
}
async function more(level) {
  const few = level > 1.6 && Math.random() < 0.5, gap = level < 2 ? 2 : 1, a = 1 + Math.floor(Math.random() * (5 - gap)), all = k.shuffle(ALL), up = Math.random() < 0.5; let clean = true;
  const nums = up ? [a, a + gap] : [a + gap, a], two = nums.map((n, i) => newBus((i ? k.shuffle(ALL) : all).slice(0, n))), good = few === up ? 0 : 1, w = few ? 'fewer' : 'more';
  Object.assign(g, { kind: 'more', two }); k.play.engine(); k.move(two[0], { x: 0 }, 1.3, k.ease); await k.move(two[1], { x: 0 }, 1.6, k.ease);
  for (;;) {
    const v = await k.ask(`Which bus has ${w} friends? Tap the bus.`, { help: !clean, hint: () => twoSpot(good) });
    if (v !== good) { clean = false; k.play.wiggle(); } else k.play.ding();
    for (const i of [0, 1]) await count(two[i], nums[i]);
    await k.say(`${big(NUM[Math.max(...nums)])} is more than ${NUM[Math.min(...nums)]}.`); if (v === good) break;
  }
  k.confetti(); await k.say(few ? 'You found the bus with fewer friends!' : 'You found the bus with more friends!'); leave(two[0]); await leave(two[1]); return clean;
}
const twoSpot = i => { const s = k.stage, h = k.wide ? s.h : s.h + k.tray.h; return { x: s.x + (k.wide ? k.W : s.w) / 2, y: s.y + h * (i ? 0.76 : 0.29), s: Math.min(s.w / 420, h / 470) }; };

export default {
  id: 'bus', name: 'Frog Bus', host: 'grumbold', color: '#e4574a', rounds: 5, about: 'Counting up to 5, matching numbers to amounts, more and fewer.',
  chat: ['How many people are in your home?', 'Can you find three spoons?'],
  emblem(c) { c.save(); c.scale(0.27, 0.27); c.translate(0, 20); drawBus(this.pic ??= { x: 0, seats: ['bramble', 'drizzle', 'tatters'], lit: -1 }, 0, 0, 1); c.restore(); },
  round: (i, level) => [putOn, howMany, putOn, more, putOn][i](level),
  draw() {
    const c = k.c, p = busSpot();
    if (g.kind === 'more') { g.two.forEach((b, i) => { const q = twoSpot(i); road(q.y + 104 * q.s); drawBus(b, q.x, q.y, q.s); k.hit(q.x, q.y - 20 * q.s, 150 * q.s, () => k.answer(i), 'two' + i); }); return; }
    if (!g.bus) return; road(p.y + 104 * p.s); drawBus(g.bus, p.x, p.y, p.s, g.kind === 'put' ? g.off : null); k.trayBack(g.kind === 'put' ? '#d9d2e2' : undefined);
    if (g.kind === 'put') {
      const s = k.stage; k.at(s.x + 52 * k.z, s.y + 46 * k.z, k.z, c => { k.paper(c, '#8a7a90', box(-4, 30, 8, 40, 3)); k.paper(c, '#fff8ea', box(-38, -38, 76, 76, 18)); sign(g.n, 38); });
      g.wait.forEach((id, i) => { if (!id) return; const t = k.slot(i, 6); k.thing('w' + id, t.x, t.y, t.r, () => k.friend(id, 0, 0, t.r / 98, { key: 'wait' + id }), { tap: () => g.hop(id), drop: (x, y) => { if (y < k.stage.y + k.stage.h && x < k.stage.x + k.stage.w) g.hop(id); } }); });
      const q = goSpot(); k.button(q.x, q.y, 36 * k.z, '#3f9b62', k.tick, () => { if (k.answer('go')) k.play.pop(); }, { key: 'go', pulse: g.bus.seats.length === g.n ? 1 : 0 });
    } else g.opts.forEach((n, i) => { const t = k.slot(i, g.opts.length); c.globalAlpha = g.no.includes(n) ? 0.45 : 1; k.button(t.x, t.y, t.r * 0.86, '#fff8ea', r => sign(n, r), () => k.answer(n), { square: true, key: 'n' + n }); c.globalAlpha = 1; });
  },
  lines: () => [1, 2, 3, 4, 5].flatMap(n => [put(n), many(n), few(n), total(n), `That's the number ${NUM[n]}. Let's count the friends.`, `${big(NUM[n])}. Can you find the number ${NUM[n]}?`, big(NUM[n]) + '.', that(n), ...[1, 2, 3, 4].filter(m => m < n).map(m => `${big(NUM[n])} is more than ${NUM[m]}.`)])
    .concat(that(0), 'Let\'s count.', 'How many friends are on the bus?', 'Which bus has more friends? Tap the bus.', 'Which bus has fewer friends? Tap the bus.', 'You found the bus with fewer friends!', 'You found the bus with more friends!')
};
function road(y) { const c = k.c; c.fillStyle = '#6f6480'; c.fillRect(-5, y - 26 * k.z, k.W + 10, 46 * k.z); c.fillStyle = '#8b7f9c'; c.fillRect(-5, y - 26 * k.z, k.W + 10, 5); c.fillStyle = '#fff3d8'; for (let x = 10; x < k.W; x += 60) c.fillRect(x, y + 2 * k.z, 30, 5); }
