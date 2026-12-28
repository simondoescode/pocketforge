// Puts the screens (src/) into apps/pocket-notes/app.js, with React and Material UI inside, so the app needs nothing from the network.
// The app's other files (store.js, editor.js and so on) are plain modules, edited where they are, and are not packed in.
import { build } from 'esbuild';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SRC = path.join(HERE, 'src'), APP = path.join(HERE, '../../apps/pocket-notes');
const outside = { name: 'the app’s own files', setup(b) { b.onResolve({ filter: /^\.\// }, a => { if (a.resolveDir !== SRC || fs.existsSync(path.join(SRC, a.path))) return; if (!fs.existsSync(path.join(APP, a.path))) throw new Error('No such file: ' + a.path); return { path: a.path, external: true }; }); } };
const r = await build({
  entryPoints: [path.join(SRC, 'app.jsx')], outfile: path.join(APP, 'app.js'), bundle: true, minify: true, format: 'esm', target: 'es2022', jsx: 'automatic', legalComments: 'none', metafile: true, plugins: [outside], define: { 'process.env.NODE_ENV': '"production"' },
  banner: { js: '// Built from sources/pocket-notes/src. Do not edit: change the files there and run "npm run build".\n/*! React, Material UI, Emotion and others | MIT License | https://react.dev https://mui.com https://emotion.sh */' }
});
console.log(Math.round(Object.values(r.metafile.outputs)[0].bytes / 1024) + ' KB');
