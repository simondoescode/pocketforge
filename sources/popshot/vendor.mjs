// Makes the cut-down Three.js in apps/popshot/vendor. Run `npm install`, then `npm run vendor`.
// A new Three.js name has to be added to three-entry.js first.
import { build } from 'esbuild';
await build({ entryPoints: ['three-entry.js'], outfile: '../../apps/popshot/vendor/three.js', bundle: true, minify: true, format: 'esm', legalComments: 'inline' });
