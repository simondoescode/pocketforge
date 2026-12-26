// Hidden sliders, opened with ?tune, so the feel can be set by playing. Changes last until the page is reloaded.
import { TUNE, FORCE } from './sim.js';
const ROWS = [['gravity', 4, 20, 0.5], ['friction', 0.1, 1.2, 0.05], ['damp', 0, 3, 0.1], ['drag', 0, 1, 0.05], ['wide', 1.5, 4, 0.1], ['lift', 0, 1, 0.05], ['still', 0.01, 0.2, 0.01], ['stillFor', 0.1, 2, 0.1], ['least', 0.5, 5, 0.5], ['most', 3, 12, 0.5], ['sub', 1, 4, 1], ['gust', 0, 4, 0.1], ['gustTime', 0.5, 4, 0.5], ['pigeon', 0, 4, 0.1], ['shoeMass', 0.2, 4, 0.1], ['shoeSpeed', 3, 25, 0.5], ['grease', 0, 0.7, 0.05]];
const WORDS = { gravity: 'Gravity', friction: 'Friction', damp: 'Spin damping', drag: 'Air drag', wide: 'Platform width', lift: 'Drop height', still: 'Counts as still', stillFor: 'Still for, s', least: 'Settle at least, s', most: 'Settle at most, s', sub: 'Steps per tick', gust: 'Gust strength', gustTime: 'Gust length, s', pigeon: 'Pigeon shove', shoeMass: 'Shoe weight', shoeSpeed: 'Shoe speed', grease: 'Greased friction' };
export function panel(extra = {}) {
  const d = document.createElement('details'); d.id = 'tune'; d.innerHTML = '<summary>Tune</summary><div></div>'; const box = d.querySelector('div');
  for (const [k, lo, hi, by] of ROWS) { const l = document.createElement('label'), show = () => { l.firstChild.textContent = `${WORDS[k]}: ${TUNE[k]}`; }; l.innerHTML = `<span></span><input type="range" min="${lo}" max="${hi}" step="${by}" value="${TUNE[k]}">`; l.querySelector('input').oninput = e => { TUNE[k] = +e.target.value; show(); }; show(); box.append(l); }
  for (const [name, fn] of Object.entries(extra)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = fn; box.append(b); }
  const c = document.createElement('button'); c.type = 'button'; c.textContent = 'Copy settings'; c.onclick = () => navigator.clipboard?.writeText(JSON.stringify({ TUNE, FORCE })); box.append(c); document.body.append(d); return d;
}
