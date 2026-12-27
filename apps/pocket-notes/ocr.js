// Reads the words in a picture, on this device. The reader is about 5 MB, fetched the first time and then kept (see sw.js).
let client = null, idle = 0, queue = Promise.resolve();
const here = f => new URL('./ocr/' + f, import.meta.url).href;

async function model() {
  const r = await fetch(here('eng.gz')); if (!r.ok) throw new Error('reader');
  const b = new Uint8Array(await r.arrayBuffer());
  return b[0] === 0x1f && b[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.buffer;
}
async function start() {
  const { OCRClient, supportsFastBuild } = await import('./ocr/lib.js');
  if (!supportsFastBuild()) throw new Error('This browser is too old to read text.');
  const c = new OCRClient({ workerURL: here('tesseract-worker.js') });
  try { await c.loadModel(await model()); } catch (e) { c.destroy(); throw e; }
  return c;
}
/** Is the reader already on this device? */
export const isReady = async () => 'caches' in globalThis && !!await caches.match(here('eng.gz'));

/** The words in a picture, line by line, or '' if there are none. One picture at a time. */
export function readText(blob) {
  const turn = queue.then(async () => {
    clearTimeout(idle);
    try {
      client ||= start(); const c = await client, img = await createImageBitmap(blob);
      await c.loadImage(img); const words = await c.getTextBoxes('word'); await c.clearImage();
      const lines = [[]];
      for (const w of words) { if (w.flags & 1 && lines.at(-1).length) lines.push([]); if (w.confidence > .45 && w.text.trim()) lines.at(-1).push(w.text.trim()); }
      // Photos with no writing still give a few stray marks, so a line needs a real word or number in it.
      return lines.map(l => l.join(' ')).filter(l => /[\p{L}\p{N}]{2}/u.test(l)).join('\n');
    } catch (e) { const c = client; client = null; c?.then(x => x.destroy(), () => {}); throw e; }
    finally { idle = setTimeout(() => { const c = client; client = null; c?.then(x => x.destroy(), () => {}); }, 45e3); }   // gives the memory back
  });
  queue = turn.catch(() => {}); return turn;
}
