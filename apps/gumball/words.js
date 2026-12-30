// Words that fly over the road. A big one at a time in the middle, letter by letter, and small ones where something happened.
// How a word moves says what it means: good news swoops through, bad news slams down and breaks, the police come in from both sides, and coins drop into your purse.
const $ = id => document.getElementById(id);
const BAD = /ouch|crunch|oops|bump|wrecked|left!|hot hot/i, LAW = /^police|stars!|roadblocks/i, BEAT = /^(\d|go!)$/i;
export const kindOf = s => BAD.test(s) ? 'slam' : LAW.test(s) ? 'law' : BEAT.test(s) ? 'beat' : 'swoop';
export function shout(s, colour = '#fff', wide = 1) {
  $('plate').classList.remove('on'); const el = $('shout'), how = kindOf(s), n = [...s].length; el.className = ''; el.textContent = ''; if (!s) return; el.style.color = colour; el.style.fontSize = `min(${Math.min(20, 148 / s.length)}vw,${wide > 1 ? 22 : 13}vh,150px)`;
  const say = document.createElement('span'), row = document.createElement('div'); say.className = 'say'; say.textContent = s; row.ariaHidden = 'true'; row.style.setProperty('--gap', Math.min(28, 260 / n) + 'ms');
  [...s].forEach((c, i) => { const b = document.createElement('i'); b.textContent = c === ' ' ? ' ' : c; b.style.setProperty('--i', i); b.style.setProperty('--back', n - 1 - i);     // the front of a word that goes to the right is its last letter
    b.style.setProperty('--side', i < n / 2 ? -1 : 1); b.style.setProperty('--fall', ((i * 37) % 11 - 5) / 5); row.append(b); });
  el.append(say, row); void el.offsetWidth; el.classList.add(how, 'on');
}
// `side`: which side of the car it happened on, so the word whips past there.
export function pop(s, colour, side = 0) {
  const all = $('pops'), b = document.createElement('b'), pay = /\+\d+$/.test(s); b.textContent = s; b.style.color = colour; b.className = side ? 'by' : pay ? 'pay' : ''; b.style.setProperty('--side', Math.sign(side));
  const taken = new Set([...all.children].map(q => q.row)); b.row = [0, 1, 2, 3].find(r => !taken.has(r)) ?? 0; b.style.setProperty('--row', b.row); all.append(b); if (all.children.length > 5) all.firstChild.remove(); setTimeout(() => b.remove(), 950);
}
