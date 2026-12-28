// Copies the face tracker into apps/squint/vendor. Run `npm install`, then `npm run vendor`.
// The 14 MB program is stored gzipped (4 MB) and unpacked by tracker.js, so it takes less room on the phone.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const from = 'node_modules/@mediapipe/tasks-vision/', to = '../../apps/squint/vendor/';
writeFileSync(to + 'vision_bundle.mjs', readFileSync(from + 'vision_bundle.mjs', 'utf8').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '\n'));
copyFileSync(from + 'wasm/vision_wasm_module_internal.js', to + 'vision_wasm.mjs');
writeFileSync(to + 'vision_wasm.gz', gzipSync(readFileSync(from + 'wasm/vision_wasm_module_internal.wasm'), { level: 9 }));
copyFileSync(from + 'LICENSE', to + 'LICENSE.txt');
copyFileSync(from + 'NOTICE', to + 'NOTICE.txt');
const model = await fetch('https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite');
if (!model.ok) throw new Error('model: ' + model.status);
writeFileSync(to + 'face.tflite', Buffer.from(await model.arrayBuffer()));
