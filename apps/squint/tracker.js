// The face tracker, in a worker so it never holds up the drawing. It takes one small camera picture at a time and
// answers with where both eyes are in it. Pictures are dropped as soon as they are read.
import { FaceDetector } from './vendor/vision_bundle.mjs';

const here = f => new URL(f, import.meta.url).href;
let finder, last = null;

async function wasm() {
  const r = await fetch(here('vendor/vision_wasm.gz'));
  if (!r.ok) throw new Error('tracker file ' + r.status);
  let b = await r.blob();
  const head = new Uint8Array(await b.slice(0, 2).arrayBuffer());
  if (head[0] === 0x1f && head[1] === 0x8b) b = await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob();   // some servers unpack it themselves
  return URL.createObjectURL(new Blob([b], { type: 'application/wasm' }));
}

async function start() {
  finder = await FaceDetector.createFromOptions(
    { wasmLoaderPath: here('vendor/vision_wasm.mjs'), wasmBinaryPath: await wasm() },
    { baseOptions: { modelAssetPath: here('vendor/face.tflite'), delegate: 'CPU' }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 });
  postMessage({ ready: true });
}

onmessage = ({ data }) => {
  if (data.start) { start().catch(e => postMessage({ failed: String(e?.message || e) })); return; }
  const { pic, t } = data, w = pic.width, h = pic.height, began = performance.now();
  let eyes = null;
  try {
    // With several faces about, stay with the one we were following, or else take the biggest.
    let best = -1;
    for (const d of finder.detectForVideo(pic, t).detections) {
      const [a, b, nose] = d.keypoints, dx = (b.x - a.x) * w, dy = (b.y - a.y) * h, x = (a.x + b.x) / 2 * w, y = (a.y + b.y) / 2 * h, gap = Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
      const score = gap / w - (last ? Math.hypot(x - last.x, y - last.y) / w * 2 : 0);
      // The turn is measured along the line of the eyes, so tilting the head doesn't count as turning it.
      if (!eyes || score > best) { best = score; eyes = { x, y, gap, w, h, turn: ((nose.x * w - x) * dx + (nose.y * h - y) * dy) / gap / gap * Math.sign(dx || 1) }; }
    }
  } catch (e) { postMessage({ failed: String(e?.message || e) }); }
  pic.close();
  last = eyes;
  postMessage({ eyes, t, ms: performance.now() - began });
};
