// The loading screen: a bar, what is being done right now, and something worth knowing while you wait.
const $ = id => document.getElementById(id);
const TIPS = ['Aim before you round a corner. The gun takes a moment to come up.', 'The kick is the same in every magazine, so your thumb can learn it.', 'Three in a row without dying earns Lights Up. Ten earns High Tide.', 'Crouching steadies the gun and makes you harder to hit.', 'High Tide drowns anyone on the floor, you included.', 'The Remington hits hardest inside five metres.', 'Any part on the Kar98k makes one shot to the body enough.', 'You heal five seconds after the last hit. Break away and wait.', 'Reload behind cover. Sprinting cuts the end of a reload short.', 'Ten kills with a gun earn its first finish.'];
let hiding = 0;
/** Opens the loading screen. `place` is shown large. */
export function begin(place) {
  clearTimeout(hiding); const e = $('loading'); $('loadPlace').textContent = place; $('loadTip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)]; $('loadBar').style.transition = 'none'; put(0); void $('loadBar').offsetWidth; $('loadBar').style.transition = ''; e.hidden = false; e.classList.remove('done');
}
function put(k) { $('loadBar').style.transform = `scaleX(${k})`; $('loadPct').textContent = `${Math.round(k * 100)}%`; $('loadTrack').setAttribute('aria-valuenow', Math.round(k * 100)); }
/** Says what comes next and how far along we are, then waits until that is on the screen, since the work that follows can hold the page up. */
export function bar(step, k) {
  $('loadStep').textContent = step; put(k);
  return new Promise(done => { let once = () => { once = () => {}; done(); }; requestAnimationFrame(() => setTimeout(() => once(), 0)); setTimeout(() => once(), 120); });
}
export async function done() { await bar('Ready', 1); const e = $('loading'); hiding = setTimeout(() => { e.classList.add('done'); hiding = setTimeout(() => { e.hidden = true; }, 420); }, 160); }
export function failed() { $('loading').hidden = false; $('loadStep').textContent = window.WebGL2RenderingContext ? 'Popshot could not start. Check your connection and try again.' : 'Popshot needs a browser with WebGL 2.'; $('loadRetry').hidden = false; $('loadRetry').onclick = () => location.reload(); }
