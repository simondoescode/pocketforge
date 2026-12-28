// Feelings Theatre: watch a small story, name the feeling, and choose something kind to do.
import * as k from '../kit.js';
import { big } from '../kit.js';
import { feeling, acts, icecream, present, blocks } from '../pictures.js';
const { box, circ } = k.shapes, g = {}, NAME = id => k.who(id).name;
// feels: every answer that makes sense, the likeliest first. do: [picture, what is said when it is chosen, does it help].
const STORIES = [
  { who: 'drizzle', prop: 'ice', tell: 'Drizzle has an ice cream. Oh no! It fell on the floor.', feels: ['sad', 'cross'], ask: 'What would be kind?', do: [['share', 'share an ice cream', 'You shared. Drizzle feels better!', 1], ['hug', 'give a hug', 'A hug helps. Drizzle feels better!', 1], ['laugh', 'laugh at Drizzle', 'Laughing could make Drizzle feel worse. Let\'s find something kinder.', 0]] },
  { who: 'grumbold', prop: 'blocks', other: 'lint', tell: 'Grumbold built a tall tower. Crash! Lint knocked it down.', feels: ['cross', 'sad'], ask: 'What could Grumbold do?', do: [['breathe', 'take a big slow breath', 'In, and out. Grumbold feels calmer.', 1], ['build', 'build it again together', 'Building together is fun. Grumbold feels better!', 1], ['shout', 'shout at Lint', 'Shouting could make Lint feel sad too. Let\'s find another way.', 0]] },
  { who: 'bramble', prop: 'storm', tell: 'It is dark outside. Boom! Bramble hears loud thunder.', feels: ['scared', 'sad'], ask: 'What could help Bramble?', do: [['hands', 'hold hands', 'Holding hands helps. Bramble feels safe.', 1], ['blanket', 'snuggle in a blanket', 'So cosy! Bramble feels safe.', 1], ['bang', 'bang a loud drum', 'More loud noise could feel even scarier. Let\'s find something gentle.', 0]] },
  { who: 'blink', prop: 'gift', tell: 'It is Blink\'s birthday. Look, a present!', feels: ['happy'], ask: 'What could Blink do?', do: [['thank', 'say thank you', 'Thank you! That makes everybody smile.', 1], ['cake', 'share the cake', 'Cake for everybody! How kind.', 1], ['throw', 'throw the present away', 'Then the friend who gave it could feel sad. Let\'s try another idea.', 0]] },
  { who: 'tatters', prop: 'ball', other: 'lint', tell: 'Tatters wants the ball. But Lint has the ball.', feels: ['cross', 'sad'], ask: 'What could Tatters do?', do: [['turns', 'take turns', 'One turn each. Now they are both happy!', 1], ['ask', 'ask for a turn', 'Please can I have a turn? Yes, you can!', 1], ['grab', 'grab the ball', 'Grabbing could make Lint sad. Let\'s find a fair way.', 0]] },
  { who: 'lint', prop: 'alone', tell: 'It is Lint\'s first day at school. Lint doesn\'t know anybody.', feels: ['scared', 'sad'], ask: 'What would be kind?', do: [['hello', 'say hello', 'Hello, Lint! Now Lint has a friend.', 1], ['play', 'ask Lint to play', 'Playing together! Now Lint has a friend.', 1], ['away', 'walk away', 'Then Lint would still be alone. Let\'s find something kinder.', 0]] }
];
const FEEL = ['happy', 'sad', 'cross', 'scared'], ask1 = w => `How does ${NAME(w)} feel?`, right = (w, f) => `Yes, ${NAME(w)} feels ${f}.`, could = (w, f) => `${NAME(w)} could feel ${f} too. That makes sense.`, wrong = (w, f, t) => `That face is ${f}. Look at ${NAME(w)} again. I think ${NAME(w)} feels ${t}.`;
const SHOW = { happy: { happy: true }, sad: { sad: 1, brow: 0.9, down: 0.8 }, cross: { sad: 0.7, brow: -1 }, scared: { eyes: 1.15, mouth: 0.3, brow: 1 } };
async function story(level) {
  g.bag = g.bag?.length ? g.bag : k.shuffle(STORIES); const s = g.bag.pop(), main = s.feels[0]; let clean = true; Object.assign(g, { s, mood: s.prop === 'alone' ? null : 'happy', opts: [], kind: '', p: 0, open: g.open || 0, done: false });
  if (s.prop === 'storm' || s.prop === 'gift') g.mood = null;
  k.play.twinkle(); await k.move(g, { open: 1 }, 0.9); const told = k.say(s.tell, 0.5); await k.wait(s.prop === 'gift' ? 1.4 : 2.1); if (s.prop === 'storm') k.play.thunder(); else if (s.prop === 'blocks') k.play.crackle(); else if (s.prop === 'ice') k.play.splat(); else k.play.pop(); await k.move(g, { p: 1 }, 0.45, k.ease); g.mood = main; await told;
  g.opts = level < 1.6 ? k.shuffle([main, k.pick(FEEL.filter(f => !s.feels.includes(f)))]) : FEEL; g.kind = 'feel'; const show = () => k.slot(g.opts.indexOf(main), g.opts.length);
  for (;;) { const v = await k.ask(ask1(s.who), { help: !clean, hint: show }); if (v === main) { k.play.ding(); await k.say(right(s.who, v)); break; } if (s.feels.includes(v)) { k.play.ding(); await k.say(could(s.who, v)); break; } clean = false; k.play.wiggle(); await k.say(wrong(s.who, v, main)); }
  g.kind = 'do'; g.opts = k.shuffle(s.do); await k.say(s.ask); let q = '';
  for (const o of g.opts) { g.say = o[0]; await k.say(`${big(o[1])}?`, 0.3); } g.say = null;
  for (;;) { const v = await k.ask('You choose.', { help: !clean, hint: () => k.slot(g.opts.findIndex(o => o[3]), 3) }); g.say = v[0]; if (v[3]) { g.mood = v[0] === 'breathe' ? null : 'happy'; g.done = v[0]; k.play.cheer(); await k.say(v[2]); break; } k.play.wiggle(); await k.say(v[2]); g.say = null; }
  k.confetti(); await k.wait(1); g.opts = []; await k.move(g, { open: 0 }, 0.8); return clean;
}
const frame = () => { const s = k.stage, w = Math.min(s.w * 0.96, s.h * 1.25), h = Math.min(s.h * 0.97, w * 1.16); return { x: s.x + s.w / 2, y: s.y + s.h / 2, w, h }; };
export default {
  id: 'feelings', name: 'Feelings Theatre', host: 'tatters', color: '#d0608a', rounds: 3, about: 'Naming feelings, noticing how other people feel and finding kind ways to sort things out.',
  chat: ['What makes you feel happy?', 'What helps you when you feel sad?'],
  emblem(c) { c.save(); c.translate(-24, 4); c.scale(0.62, 0.62); feeling(c, 'happy'); c.restore(); c.save(); c.translate(26, -4); c.scale(0.62, 0.62); feeling(c, 'sad'); c.restore(); },
  round: (i, level) => story(level),
  draw() {
    const c = k.c, f = frame(), s = g.s; if (!s) return; const L = f.x - f.w / 2, T = f.y - f.h / 2, u = Math.min(f.w / 400, f.h / 350), floor = T + f.h * 0.84;
    k.paper(c, '#8a4a2c', box(L - 8, T - 6, f.w + 16, f.h + 12, 18), { shadow: 6 }); c.save(); c.beginPath(); c.roundRect(L, T, f.w, f.h, 12); c.clip();
    c.fillStyle = s.prop === 'storm' ? '#3a3f78' : { ice: '#a8e0f4', blocks: '#ffe0a8', gift: '#f8c8e0', ball: '#c4e8a8', alone: '#f8dcb0' }[s.prop]; c.fillRect(L, T, f.w, f.h); if (s.prop === 'storm' && g.p > 0 && !g.done && !k.calm() && Math.sin(k.time * 0.9) > 0.985) { c.fillStyle = 'rgba(255,255,230,.35)'; c.fillRect(L, T, f.w, f.h); }
    k.paper(c, '#c98a52', box(L - 5, floor, f.w + 10, f.h, 2), { shadow: 0 });
    const two = !!s.other, X = f.x - (two ? 86 : s.prop === 'alone' ? 40 : 30) * u, Y = floor - 74 * u, m = SHOW[g.mood] || {};
    if (s.prop === 'storm') { k.paper(c, '#6a4a3c', box(f.x + 66 * u, T + 50 * u, 88 * u, 96 * u, 8)); c.fillStyle = '#20244e'; c.fillRect(f.x + 74 * u, T + 58 * u, 72 * u, 80 * u); if (g.p) k.at(f.x + 110 * u, T + 98 * u, u * 0.9, c => k.paper(c, '#ffe26a', k.shapes.poly(6, -36, -20, 6, -3, 6, -10, 36, 20, -8, 3, -8), { shadow: 0 })); }
    if (two) k.friend(s.other, f.x + 96 * u, Y, 0.72 * u, { key: 'other', happy: !!g.done, look: -0.8, brow: g.p && !g.done ? 0.8 : 0 });
    k.friend(s.who, X, Y, 0.95 * u, { key: 'star', look: g.kind ? 0 : 0.6, ...m });
    if (s.prop === 'ice') k.at(X + (66 + 12 * g.p) * u, (Y - 14 * u) + (floor + 6 * u - (Y - 14 * u)) * g.p, 0.62 * u, icecream, g.p * 2.8);
    if (s.prop === 'blocks') { const w = !!g.done && g.done === 'build'; if (g.p < 0.5 || w) k.at(f.x + 8 * u, floor - 32 * u, 0.8 * u, blocks); else [['#4fa3d8', -20, 0.4], ['#f0a03c', 22, -0.7], ['#62b86c', 58, 1]].forEach(([q, x, a]) => k.at(f.x + x * u - 6 * u, floor + 2 * u, 0.8 * u, c => { k.paper(c, q, box(-20, -20, 40, 40, 6)); }, a)); }
    if (s.prop === 'gift') k.at(f.x + 100 * u, floor - 30 * u - (1 - g.p) * 200 * u, u, present);
    if (s.prop === 'ball') k.at(f.x + (g.done ? 6 : 52) * u, floor - 16 * u - (g.done ? Math.abs(Math.sin(k.time * 5)) * 40 * u : 0), 0.5 * u, acts.play);
    if (s.prop === 'alone' && g.done) k.friend('drizzle', f.x + 106 * u, Y, 0.72 * u, { key: 'pal', happy: true });
    if (g.done && s.prop !== 'blocks' && s.prop !== 'ball') k.at(X + 84 * u, T + 96 * u, 0.9 * u, acts[g.done]);
    const cw = f.w * (0.5 - 0.4 * (g.open || 0)); for (const q of [-1, 1]) { const x = q < 0 ? L : L + f.w - cw; k.paper(c, '#c43a55', box(x, T - 5, cw, f.h + 10, 4)); c.strokeStyle = 'rgba(90,10,40,.25)'; c.lineWidth = 5; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x + cw * i / 5, T); c.lineTo(x + cw * i / 5, T + f.h); c.stroke(); } }
    for (let i = 0; i < 8; i++) k.paper(c, i % 2 ? '#d94a66' : '#c43a55', c => { c.ellipse(L + (i + 0.5) * f.w / 8, T - 2, f.w / 16 + 2, 30 * u, 0, 0, k.TAU); }, { shadow: 2 }); c.restore();
    k.trayBack(); g.opts.forEach((o, i) => { const t = k.slot(i, g.opts.length), id = g.kind === 'feel' ? o : o[0], y = t.y; if (g.kind === 'feel') k.button(t.x, y - 8, t.r * 0.84, '#fff8ea', r => { k.at(0, 0, r / 54, c => feeling(c, id)); }, () => k.answer(o), { key: id }); else k.button(t.x, y, t.r * 0.86, g.say === id ? '#fff0a0' : '#fff8ea', r => k.at(0, 0, r / 68, acts[id]), () => k.answer(o), { key: id, square: true }); if (g.kind === 'feel' && k.save.words) k.text(id, t.x, y + t.r * 0.95, 16 * k.z); });
  },
  lines: () => STORIES.flatMap(s => [s.tell, ask1(s.who), s.ask, ...s.do.flatMap(o => [`${big(o[1])}?`, o[2]]), right(s.who, s.feels[0]), ...s.feels.slice(1).map(f => could(s.who, f)), ...FEEL.filter(f => !s.feels.includes(f)).map(f => wrong(s.who, f, s.feels[0]))]).concat('You choose.')
};
