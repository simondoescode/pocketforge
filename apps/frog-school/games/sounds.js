// Sound Safari: first sounds, clapping the beats in a word, and rhymes.
import * as k from '../kit.js';
import { NUM, big } from '../kit.js';
import { word } from '../pictures.js';
const { circ, box } = k.shapes, g = {};
// Sounds that can be stretched are said by themselves. The others are only ever heard at the front of a word.
const SOUNDS = { sss: ['sock', 'sun', 'soap'], mmm: ['moon', 'mouse', 'mushroom'], fff: ['fish', 'fork', 'feather'], b: ['ball', 'bus', 'banana', 'boat', 'bee'], h: ['hat', 'house', 'hen'], t: ['tent', 'tomato', 'teddy'] };
const LONG = ['sss', 'mmm', 'fff'], first = w => Object.keys(SOUNDS).find(q => SOUNDS[q].includes(w));
const BEATS = { cat: 'cat', sun: 'sun', teddy: 'ted, dy', mushroom: 'mush, room', feather: 'fea, ther', banana: 'ba, na, na', tomato: 'to, ma, to', umbrella: 'um, brell, a', butterfly: 'but, ter, fly' };
const RHYMES = [['cat', 'hat'], ['moon', 'spoon'], ['fish', 'dish'], ['bee', 'tree'], ['sock', 'clock'], ['star', 'car'], ['mouse', 'house'], ['boat', 'coat']];
const cap = w => big(w), hungry = (q, w) => q.length > 1 ? `I'm hungry for things that start with {${q}}, like ${w}.` : `I'm hungry for things that start like ${w}.`;
const hunt = (q, w) => q.length > 1 ? `Which one starts with {${q}}?` : `Which one starts like ${w}?`;
const yes = q => q.length > 1 ? `Yes! It starts with {${q}}. Yum!` : 'They start the same. Yum!', no = q => q.length > 1 ? `That doesn't start with {${q}}.` : 'They don\'t start the same.';
// Words are said one by one, so a pair can be heard side by side.
const both = async (a, b) => { await k.say(`${cap(a)}.`, 0.05); await k.say(`${cap(b)}.`, 0.1); };
const home = () => { const s = k.stage; return { x: s.x + s.w / 2, y: s.y + s.h * 0.6, s: Math.min(s.w / 260, s.h / 270) }; };
async function eat(v) { const m = home(); g.fly = { id: v, ...k.slot(g.opts.indexOf(v), g.opts.length), s: 1 }; g.opts = g.opts.map(q => q === v ? null : q); g.open = 1; k.play.whoosh(); await k.move(g.fly, { x: m.x, y: m.y - 20 * m.s, s: 0.35 }, 0.5); g.fly = null; g.open = 0; g.chew = 1; k.play.chomp(); await k.wait(0.6); g.chew = 0; }

async function starts(level) {
  const keys = level < 1.7 ? LONG : Object.keys(SOUNDS), q = k.pick(keys.filter(x => x !== g.was)); g.was = q; let clean = true; const [like, ...rest] = k.shuffle(SOUNDS[q]), n = level < 1.7 ? 1 : 2, targets = rest.slice(0, n);
  const others = k.shuffle(Object.keys(SOUNDS).filter(x => x !== q)).slice(0, n === 1 ? 1 : 2).map(x => k.pick(SOUNDS[x])); Object.assign(g, { kind: 'starts', opts: k.shuffle([...targets, ...others]), show: like, beats: null });
  await k.say(hungry(q, like)); let left = n;
  while (left) { const v = await k.ask(hunt(q, like), { help: !clean, hint: () => { const i = g.opts.findIndex(o => targets.includes(o)); return k.slot(i, g.opts.length); } });
    if (targets.includes(v)) { left--; k.play.ding(); g.yum = 1; await (q.length > 1 ? k.say(`${cap(v)}.`) : both(like, v)); await k.say(yes(q)); await eat(v); g.yum = 0; } else { clean = false; k.play.wiggle(); await (q.length > 1 ? k.say(`${cap(v)}.`) : both(like, v)); await k.say(no(q)); } }
  k.confetti(); k.play.cheer(); await k.wait(0.8); return clean;
}
async function beats(level) {
  const w = k.pick(Object.keys(BEATS).filter(x => x !== g.wasB && (level > 1.6 || x !== 'umbrella'))); g.wasB = w; const n = BEATS[w].split(', ').length; let clean = true; Object.assign(g, { kind: 'beats', show: w, opts: [], beats: 0, n: 0 });
  await k.say('Let\'s clap a word!');
  const demo = async () => { g.beats = 0; g.n = n; for (const [i, q] of BEATS[w].split(', ').entries()) { g.beats = i + 1; k.play.clap(); g.clap = k.time; await k.say(`${w} ${i + 1}`, 0.12, BEATS[w].split(', ').slice(0, i + 1).join('-')); } await k.wait(0.3); };
  await k.say(`${cap(w)}.`); await demo();
  for (let go = 0; ; go++) {
    g.beats = 0; g.n = 0; g.last = 1e9; g.mine = true; k.ask('Your turn! Tap the drum for each clap.', { hint: drumAt }).then(() => {}); while (g.beats === 0 || (g.beats < 7 && k.time - g.last < 1.5)) await k.wait(0.1); g.mine = false; k.answer(0); const got = g.beats;
    if (got === n) break; clean = false; k.play.wiggle(); await k.say(`That was ${NUM[Math.min(got, 7)]}. Let's listen again.`); await demo(); if (go > 0) { await k.say(`${cap(w)} has ${NUM[n]} ${n > 1 ? 'claps' : 'clap'}.`); return false; }
  }
  k.play.cheer(); k.confetti(); await k.say(`${cap(w)} has ${NUM[n]} ${n > 1 ? 'claps' : 'clap'}.`); return clean;
}
async function rhyme(level) {
  const p = k.pick(RHYMES.filter(x => x !== g.wasR)); g.wasR = p; const [a, b] = Math.random() < 0.5 ? p : [p[1], p[0]], others = k.shuffle(RHYMES.filter(x => x !== p)).slice(0, level < 1.7 ? 1 : 2).map(x => k.pick(x).toString()).filter(x => first(x) !== first(b) || !first(x)); let clean = true;
  while (others.length < 1) { const x = k.pick(k.pick(RHYMES.filter(x => x !== p))); if (first(x) !== first(b)) others.push(x); }
  Object.assign(g, { kind: 'rhyme', show: a, opts: k.shuffle([b, ...others]), beats: null }); await k.say('Rhyming words sound the same at the end.'); for (const v of g.opts) { g.say = v; await k.say(`${cap(v)}.`, 0.25); } g.say = null;
  for (;;) { const v = await k.ask(`What rhymes with ${a}?`, { help: !clean, hint: () => k.slot(g.opts.indexOf(b), g.opts.length) }); g.say = null; if (v === b) break; clean = false; k.play.wiggle(); await both(a, v); await k.say('They don\'t sound the same at the end.'); }
  k.play.ding(); g.yum = 1; await both(a, b); await k.say('They rhyme!'); await eat(b); g.yum = 0; k.confetti(); await k.wait(0.6); return clean;
}
const drumAt = () => ({ x: k.tray.x + k.tray.w / 2, y: k.tray.y + k.tray.h / 2 });
export default {
  id: 'sounds', name: 'Sound Safari', host: 'drizzle', color: '#4fa3d8', rounds: 5, quiet: true, about: 'Hearing first sounds, clapping the beats in words and spotting rhymes. These come before reading.',
  chat: ['What sound does your name start with?', 'Can you clap your name?'],
  emblem(c) { c.save(); c.scale(0.55, 0.55); word(c, 'moon'); c.restore(); c.strokeStyle = '#fff8ea'; c.lineWidth = 5; c.lineCap = 'round'; for (const r of [36, 48]) for (const s of [0, Math.PI]) { c.beginPath(); c.arc(0, 0, r, s - 0.5, s + 0.5); c.stroke(); } },
  round: (i, level) => [starts, beats, rhyme, starts, beats][i](level),
  draw() {
    const c = k.c, m = home(), s = k.stage; if (!g.kind) return; const yum = g.yum && !g.open && !g.chew;
    k.friend('grumbold', m.x, m.y, m.s, { key: 'monster', happy: yum, mouth: g.open || k.mouth(), chew: g.chew || 0, down: 0.3 });
    if (g.show) k.at(s.x + s.w * (k.wide ? 0.17 : 0.17), s.y + 50 * k.z, 0.86 * k.z, c => { k.paper(c, '#ffffff', circ(0, 0, 54)); k.at(0, 0, 0.82 + (g.kind === 'beats' && k.time - g.clap < 0.2 ? 0.14 : 0), c => word(c, g.show)); });
    if (g.kind === 'beats') { const n = Math.max(g.n || 0, g.beats || 0); for (let i = 0; i < n; i++) { const x = s.x + s.w * 0.5 + (i - (n - 1) / 2) * 40 * k.z + (k.wide ? 0 : 50), y = s.y + 34 * k.z; k.paper(c, i < g.beats ? '#ffd24a' : '#fff8ea', circ(x, y, 15 * k.z)); } }
    k.trayBack();
    if (g.kind === 'beats') { const d = drumAt(), r = Math.min(k.tray.h, k.tray.w) * 0.36, on = k.time - g.hitAt < 0.15 ? 0.93 : 1; k.at(d.x, d.y, r / 60 * on, c => { k.paper(c, '#e4695a', box(-56, -22, 112, 64, 18)); for (let i = -2; i < 3; i++) { c.strokeStyle = '#ffe07a'; c.lineWidth = 4; c.beginPath(); c.moveTo(i * 22 - 8, -16); c.lineTo(i * 22 + 8, 38); c.stroke(); } k.paper(c, '#fff3d8', c => { c.ellipse(0, -22, 57, 21, 0, 0, k.TAU); }); });
      k.hit(d.x, d.y, r * 1.25, () => { k.play.drum(); g.hitAt = k.time; if (g.mine) { g.beats++; g.last = k.time; } }, 'drum'); }
    g.opts.forEach((v, i) => { if (!v) return; const t = k.slot(i, g.opts.length); k.thing('p' + v, t.x, t.y, t.r, c => { k.paper(c, g.say === v ? '#fff0a0' : '#ffffff', circ(0, 0, t.r * 0.96)); k.at(0, 0, t.r / 66, c => word(c, v)); }, { tap: () => k.answer(v), drop: (x, y) => { if (y < s.y + s.h && x < s.x + s.w) k.answer(v); } }); });
    if (g.fly) k.at(g.fly.x, g.fly.y, g.fly.s * k.z, c => word(c, g.fly.id));
  },
  lines() {
    const out = ['Let\'s clap a word!', 'Your turn! Tap the drum for each clap.', 'Rhyming words sound the same at the end.', ...[1, 2, 3, 4, 5, 6, 7].map(n => `That was ${NUM[n]}. Let's listen again.`)], all = [...new Set(RHYMES.flat())];
    for (const w of new Set([...all, ...Object.values(SOUNDS).flat(), ...Object.keys(BEATS)])) out.push(`${cap(w)}.`);
    for (const q in SOUNDS) { out.push(yes(q), no(q)); for (const w of SOUNDS[q]) out.push(hungry(q, w), hunt(q, w)); }
    for (const w in BEATS) { const n = BEATS[w].split(', ').length; out.push(`${cap(w)} has ${NUM[n]} ${n > 1 ? 'claps' : 'clap'}.`); for (let i = 1; i <= n; i++) out.push(`${w} ${i}`); }
    for (const a of all) out.push(`What rhymes with ${a}?`); out.push('They rhyme!', 'They don\'t sound the same at the end.');
    return out;
  }
};
