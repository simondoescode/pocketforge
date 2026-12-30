// The rules, with no drawing code, so scripts can play them on their own. Nothing here changes a board: each pour gives back a new one.
// A board is { caps, mark, of, spec, col, total, jars, hid }. jars hold unit numbers from the bottom up, col says which colour each unit is, and
// hid says which units are still a mystery. As text, a jar is its size then its units from the bottom: "4abA" holds four, and a capital is a mystery.
// Three kinds of jar carry a mark after the size, which is what spec holds:
//   "4=c" has a label and takes only colour c     "4!c" has a lid that stays shut until colour c is finished     "4~" is a funnel: one unit at a time
const A = 97, JAR = /^([3-5])(?:([=!])([a-j])|(~))?([a-jA-J]*)$/;

export function parse(code) {
  const col = [], hid = [], total = [], caps = [], mark = [], of = [], spec = [];
  const jars = code.split(',').map(s => {
    const [, size, m, c, funnel, units] = s.match(JAR);
    caps.push(+size); mark.push(m || funnel || ''); of.push(c ? c.charCodeAt(0) - A : -1); spec.push(size + (m ? m + c : funnel || ''));
    return [...units].map(ch => {
      const c = ch.toLowerCase().charCodeAt(0) - A;
      col.push(c); hid.push(ch < 'a'); total[c] = (total[c] || 0) + 1;
      return col.length - 1;
    });
  });
  return open({ caps, mark, of, spec, col, total, jars, hid });
}
// A lidded jar can't be poured from or into until its colour is finished in another jar.
export const shut = (b, i) => b.mark[i] === '!' && !b.jars.some((j, k) => j.length && b.col[j[0]] === b.of[i] && finished(b, k));

// What the solver works on: one string of colours for each jar.
export const plain = b => b.jars.map(j => j.map(u => String.fromCharCode(A + b.col[u])).join(''));

export function finished(b, i) {
  const j = b.jars[i];
  return j.length > 0 && j.length === b.total[b.col[j[0]]] && j.every(u => b.col[u] === b.col[j[0]]);
}
export const won = b => b.jars.every((j, i) => !j.length || finished(b, i));

// How many units would move from jar i to jar k. None means the pour isn't allowed.
export function amount(b, i, k) {
  const from = b.jars[i], to = b.jars[k];
  if (i === k || !from.length || to.length >= b.caps[k] || finished(b, i) || shut(b, i) || shut(b, k)) return 0;
  const c = b.col[from.at(-1)];
  if (b.mark[k] === '=' && b.of[k] !== c) return 0;
  if (b.mark[i] === '~' || b.mark[k] === '~') return to.length && b.col[to.at(-1)] !== c ? 0 : 1;
  if (to.length && b.col[to.at(-1)] !== c) return 0;
  // A mystery of the same colour reaches the top as the ones above it leave, so it flows out with them.
  let n = 1;
  while (n < from.length && b.col[from.at(-1 - n)] === c) n++;
  return Math.min(n, b.caps[k] - to.length);
}

export function pour(b, i, k) {
  const n = amount(b, i, k);
  return n ? { board: move(b, i, k, n), move: [i, k, n] } : null;
}
// Mysteries that have been seen stay seen.
export const unpour = (b, [i, k, n]) => move(b, k, i, n);

function move(b, i, k, n) {
  const jars = b.jars.slice(), cut = jars[i].length - n;
  jars[k] = jars[k].concat(jars[i].slice(cut));
  jars[i] = jars[i].slice(0, cut);
  return open({ ...b, jars });
}
// Whatever is on top can be seen, and so can everything in a finished jar.
function open(b) {
  const hid = b.hid.slice();
  b.jars.forEach((j, i) => { if (j.length) hid[j.at(-1)] = false; if (finished(b, i)) j.forEach(u => { hid[u] = false; }); });
  return { ...b, hid };
}
