// Makes the two cut-down libraries in apps/wobble-tower/vendor. Run `npm install`, then `npm run vendor`.
// A new Three.js or Planck.js name has to be added to its entry file first.
import { build } from 'esbuild';
for (const lib of ['three', 'planck'])
  await build({ entryPoints: [`${lib}-entry.js`], outfile: `../../apps/wobble-tower/vendor/${lib}.js`, bundle: true, minify: true, format: 'esm', legalComments: 'inline' });
