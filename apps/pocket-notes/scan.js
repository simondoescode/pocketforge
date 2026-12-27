// The document scanner: photo, corners, straightened page, and how it should look. Pages come back as { blob, thumb }.
const $ = id => document.getElementById(id);
const LOOKS = [['colour', 'Colour'], ['grey', 'Grey'], ['clean', 'Black and white']];
const IN = 3000, OUT = 2500;
let lib = null, pages = [], at = 0, corners = null, finish = null, todo = [], busy = false, drawn = 0;

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const toJpeg = (c, q) => new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('page'))), 'image/jpeg', q));
async function load(blob, most) {
  const img = await createImageBitmap(blob, { imageOrientation: 'from-image' }), k = Math.min(1, most / Math.max(img.width, img.height)), c = canvas(img.width * k, img.height * k), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); img.close(); return c;
}
/** Even out the light by comparing each spot with the paper around it, so shadows and yellow lamps go. */
function relight(c, look) {
  const { width: w, height: h } = c, g = c.getContext('2d', { willReadFrequently: true }), px = g.getImageData(0, 0, w, h), d = px.data;
  if (look === 'colour') {   // lift each spot by how dark the brightest paper near it is, so colours stay and shadows fade
    const s = canvas(w / 24, h / 24), sg = s.getContext('2d', { willReadFrequently: true }), W = s.width, H = s.height; sg.imageSmoothingQuality = 'high'; sg.drawImage(c, 0, 0, W, H);
    const sp = sg.getImageData(0, 0, W, H), sd = sp.data, r = Math.max(2, Math.round(Math.max(W, H) / 14)); let a = Float32Array.from({ length: W * H }, (_, i) => (sd[i * 4] * 77 + sd[i * 4 + 1] * 150 + sd[i * 4 + 2] * 29) / 256);
    const pass = (across, most) => { const o = new Float32Array(a.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0, n = 0; for (let k = -r; k <= r; k++) { const X = across ? x + k : x, Y = across ? y : y + k; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = a[Y * W + X]; if (most) v = Math.max(v, q); else { v += q; n++; } } o[y * W + x] = most ? v : v / n; } a = o; };
    pass(true, true); pass(false, true); pass(true); pass(false);
    a.forEach((v, i) => { sd[i * 4] = sd[i * 4 + 1] = sd[i * 4 + 2] = v; }); sg.putImageData(sp, 0, 0);
    const big = canvas(w, h), bg = big.getContext('2d', { willReadFrequently: true }); bg.imageSmoothingQuality = 'high'; bg.drawImage(s, 0, 0, w, h); const p = bg.getImageData(0, 0, w, h).data;
    for (let i = 0; i < d.length; i += 4) { const k = 1.1 * 248 / Math.max(80, p[i]); d[i] = d[i] * k - 18; d[i + 1] = d[i + 1] * k - 18; d[i + 2] = d[i + 2] * k - 18; }
    return g.putImageData(px, 0, 0);
  }
  const s = canvas(w / 8, h / 8), sg = s.getContext('2d', { willReadFrequently: true }); sg.drawImage(c, 0, 0, s.width, s.height);
  const sp = sg.getImageData(0, 0, s.width, s.height), sd = sp.data, W = s.width + 1, sum = new Float64Array(W * (s.height + 1)), r = Math.max(4, Math.round(Math.max(s.width, s.height) / 22));
  for (let y = 0; y < s.height; y++) for (let x = 0, row = 0; x < s.width; x++) { const i = (y * s.width + x) * 4; row += (sd[i] * 77 + sd[i + 1] * 150 + sd[i + 2] * 29) / 256; sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + row; }
  for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) {
    const a = Math.max(0, x - r), b = Math.min(s.width, x + r + 1), t = Math.max(0, y - r), u = Math.min(s.height, y + r + 1), i = (y * s.width + x) * 4;
    sd[i] = sd[i + 1] = sd[i + 2] = (sum[u * W + b] - sum[t * W + b] - sum[u * W + a] + sum[t * W + a]) / ((b - a) * (u - t));
  }
  sg.putImageData(sp, 0, 0); const big = canvas(w, h), bg = big.getContext('2d', { willReadFrequently: true }); bg.imageSmoothingQuality = 'high'; bg.drawImage(s, 0, 0, w, h); const p = bg.getImageData(0, 0, w, h).data;
  const from = look === 'clean' ? .7 : .3, span = (look === 'clean' ? .9 : 1) - from;
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = ((d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) / 256 / Math.max(40, p[i]) - from) / span * 255;
  g.putImageData(px, 0, 0);
}
async function render(p, most) {
  const c = await load(p.flat, most); relight(c, p.look); if (!p.turn) return c;
  const side = p.turn % 2, o = canvas(side ? c.height : c.width, side ? c.width : c.height), g = o.getContext('2d'); g.translate(o.width / 2, o.height / 2); g.rotate(p.turn * Math.PI / 2); g.drawImage(c, -c.width / 2, -c.height / 2); return o;
}
const say = t => { $('pageNote').textContent = t; };
const wait = async fn => { if (busy) return; busy = true; $('scanner').setAttribute('aria-busy', 'true'); try { await fn(); } catch (e) { console.error(e); say('That didn’t work. Try another photo.'); } busy = false; $('scanner').removeAttribute('aria-busy'); };

/** Find the page in a photo, and let the person move its corners. */
async function crop(p, again) {
  const c = await load(p.file, IN); let found = p.corners;
  if (!found) { const r = await lib.scanDocument(c, { mode: 'detect' }).catch(() => null); found = r?.success && r.isValid ? r.corners : null; }
  if (!found) { const x = c.width * .06, y = c.height * .06; found = { topLeft: { x, y }, topRight: { x: c.width - x, y }, bottomRight: { x: c.width - x, y: c.height - y }, bottomLeft: { x, y: c.height - y } }; }
  $('scanner').dataset.step = 'crop'; say(p.corners ? 'Drag the corners to the edges of the page.' : 'Check the corners, and drag any that missed the edge of the page.');
  $('cropBox').replaceChildren(); corners?.destroy();
  corners = lib.createCornerEditor({ container: $('cropBox'), image: c, corners: found, toolbar: { enabled: false }, theme: { accent: '#4c8dff' }, keyboard: true });
  $('cropBack').textContent = again || pages.length ? 'Back' : 'Cancel';
  $('cropBack').onclick = () => { todo = []; if (again || pages.length) edit(); else $('scanner').close(); };
  $('cropUse').onclick = () => wait(async () => {
    const q = corners.getCorners(), r = await lib.extractDocument(c, q, { output: 'canvas' }); if (!r.success) throw new Error(r.message);
    const k = Math.min(1, OUT / Math.max(r.output.width, r.output.height)), o = canvas(r.output.width * k, r.output.height * k), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(r.output, 0, 0, o.width, o.height);
    p.corners = q; p.flat = await toJpeg(o, .93); if (!again) { pages.push(p); at = pages.length - 1; } if (!again && todo.length) await nextPage(); else await edit();
  });
}
async function edit() {
  corners?.destroy(); corners = null; $('cropBox').replaceChildren(); $('scanner').dataset.step = 'pages';
  at = Math.max(0, Math.min(at, pages.length - 1)); const p = pages[at], mine = ++drawn;
  say(pages.length > 1 ? `Page ${at + 1} of ${pages.length}` : 'One page');
  for (const b of $('looks').children) b.setAttribute('aria-pressed', b.dataset.look === p.look);
  $('pageBefore').disabled = !at; $('pageAfter').disabled = at === pages.length - 1; for (const k of ['pageBefore', 'pageAfter', 'pageUp', 'pageDown']) $(k).hidden = pages.length < 2; $('pageUp').disabled = !at; $('pageDown').disabled = at === pages.length - 1;
  const c = await render(p, 1400); if (mine !== drawn) return; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Page ' + (at + 1)); $('sheet').replaceChildren(c);
}
const nextPage = () => crop({ file: todo.shift(), look: pages.at(-1)?.look || 'colour', turn: 0, flat: null, corners: null });
$('looks').replaceChildren(...LOOKS.map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.look = k; b.textContent = t; b.onclick = () => { for (const p of pages) if (p === pages[at] || !p.chosen) p.look = k; pages[at].chosen = true; edit(); }; return b; }));
$('pageBefore').onclick = () => { at--; edit(); }; $('pageAfter').onclick = () => { at++; edit(); };
const swap = by => { [pages[at], pages[at + by]] = [pages[at + by], pages[at]]; at += by; edit(); };
$('pageUp').onclick = () => swap(-1); $('pageDown').onclick = () => swap(1);
$('pageTurn').onclick = () => { pages[at].turn = (pages[at].turn + 1) % 4; edit(); };
$('pageCrop').onclick = () => wait(() => crop(pages[at], true));
$('pageDrop').onclick = () => { pages.splice(at, 1); if (pages.length) edit(); else $('scanner').close(); };
$('pageAdd').onclick = () => $('pageFile').click();
$('pageFile').onchange = () => { const f = [...$('pageFile').files]; $('pageFile').value = ''; if (f.length) { todo = f; wait(nextPage); } };
$('pagesDone').onclick = () => wait(async () => {
  const out = []; for (const p of pages) { say(`Saving page ${out.length + 1} of ${pages.length}…`); const c = await render(p, OUT), k = Math.min(1, 640 / Math.max(c.width, c.height)), t = canvas(c.width * k, c.height * k), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, t.width, t.height); out.push({ blob: await toJpeg(c, .85), thumb: await toJpeg(t, .78) }); }
  const done = finish; finish = null; $('scanner').close(); done(out);
});
// The back button goes back a step, and only throws pages away when pressed twice.
let warned = 0;
$('scanner').addEventListener('cancel', e => {
  if (e.target !== $('scanner') || !pages.length || Date.now() - warned < 4000) return;
  e.preventDefault(); if ($('scanner').dataset.step === 'crop') { todo = []; return edit(); }
  warned = Date.now(); say('Go back again to throw these pages away.');
});
$('scanner').addEventListener('close', () => { corners?.destroy(); corners = null; $('cropBox').replaceChildren(); $('sheet').replaceChildren(); pages = []; todo = []; at = 0; drawn++; const f = finish; finish = null; f?.([]); });

/** Scan these photos. Resolves with the finished pages, or none if the person backed out. */
export async function scanPages(files) {
  lib ||= await import('./vendor/scanic.mjs');
  pages = []; at = 0; $('scanner').dataset.step = 'crop'; say('Finding the page…'); $('scanner').showModal();
  const out = new Promise(r => { finish = r; }); todo = [...files]; wait(nextPage); return out;
}
