// The age check. It asks for a year of birth each time the game is opened, because phones and tablets get shared. Nothing is saved beyond this visit, and the year itself is never kept.
const $ = id => document.getElementById(id), KEY = 'popshot-age', LIMIT = 18, now = new Date().getFullYear();
const memo = { get() { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { sessionStorage.setItem(KEY, v); } catch (e) {} } };
/** Only the year is known, so the birthday may still be to come: they count as a year younger until next year. */
export const oldEnough = (born, year = now) => Number.isInteger(born) && year - born > LIMIT;
let open = true; export const passed = () => !open;
const rest = () => [...document.body.children].filter(e => e.id !== 'age' && e.tagName !== 'SCRIPT');
function done() { open = false; $('age').hidden = true; rest().forEach(e => { e.inert = e.id === 'panel'; }); }
function refuse() { $('ageAsk').hidden = true; $('ageNo').hidden = false; $('ageLeave').focus(); }
if (memo.get() === 'yes') done(); else {
  $('age').hidden = false; rest().forEach(e => { e.inert = true; }); const s = $('ageYear'); for (let y = now; y >= now - 110; y--) s.add(new Option(y, y));
  s.onchange = () => { $('ageGo').disabled = !s.value; }; $('ageAsk').onsubmit = e => { e.preventDefault(); if (!s.value) return; const ok = oldEnough(+s.value); memo.set(ok ? 'yes' : 'no'); if (ok) done(); else refuse(); };
  if (memo.get() === 'no') refuse();
}
