// Things to work towards. `far` says how far along you are, from what has been saved; an award is won once it reaches `n`.
import { LEVELS } from './levels.js';
import { NAMES } from './shapes.js';
const place = (s, k) => LEVELS.slice(k * 6, k * 6 + 6).filter(l => s.stars[l.i]).length;
export const AWARDS = [
  { id: 'hundred', name: 'Getting juicy', text: 'Cut 100 fruit', n: 100, far: s => s.tally.cuts },
  { id: 'thousand', name: 'Pulp friction', text: 'Cut 1,000 fruit', n: 1000, far: s => s.tally.cuts },
  { id: 'tenk', name: 'Ten thousand cuts', text: 'Cut 10,000 fruit', n: 10000, far: s => s.tally.cuts },
  { id: 'even', name: 'Dead centre', text: 'Cut a perfect half', n: 1, far: s => NAMES.filter(k => s.book[k]?.even >= 95).length },
  { id: 'book', name: 'By the book', text: 'A perfect half of every fruit', n: NAMES.length, far: s => NAMES.filter(k => s.book[k]?.even >= 95).length },
  { id: 'quarters', name: 'Quartermaster', text: 'Cut 100 fruit into quarters', n: 100, far: s => s.tally.quarters },
  { id: 'six', name: 'Six in one', text: 'Take six fruit in one swipe', n: 6, far: s => s.tally.combo },
  { id: 'streak', name: 'Unbroken', text: 'A streak of 60 fruit', n: 60, far: s => s.tally.streak },
  { id: 'ice', name: 'Thaw', text: 'Cut 100 frozen fruit', n: 100, far: s => s.tally.thawed },
  { id: 'host', name: 'Good host', text: 'Serve 10 guests in one Banquet', n: 10, far: s => s.tally.served || 0 },
  { id: 'chef', name: 'Head of the table', text: 'Serve 25 guests in one Banquet', n: 25, far: s => s.tally.served || 0 },
  { id: 'week', name: 'Seven a day', text: 'Play Today seven days running', n: 7, far: s => s.tally.days },
  { id: 'midnight', name: 'Night shift', text: 'Finish every Midnight level', n: 6, far: s => place(s, 4) },
  { id: 'journey', name: 'Well travelled', text: 'Finish every level', n: LEVELS.length, far: s => LEVELS.filter(l => s.stars[l.i]).length },
  { id: 'stars', name: 'Top shelf', text: 'Earn every star', n: LEVELS.length * 3, far: s => Object.values(s.stars).reduce((a, b) => a + b, 0) },
  { id: 'duel', name: 'Best of friends', text: 'Win a duel', n: 1, far: s => s.tally.won },
  { id: 'duels', name: 'Undisputed', text: 'Win 25 duels', n: 25, far: s => s.tally.won },
];
export const won = s => AWARDS.filter(a => a.far(s) >= a.n);
