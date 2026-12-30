// Packs the parts of Three.js the game uses into one file. Run after changing three-entry.js.
import { build } from 'esbuild';
await build({ entryPoints: ['three-entry.js'], bundle: true, minify: true, format: 'esm', legalComments: 'inline', outfile: '../../apps/lemonade-inc/vendor/three.js' });
