// Makes apps/peck-and-cover/models.bin.gz: every hen pose and every farm prop. Run `npm run models` after changing birds.mjs or props.mjs.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { cast } from './birds.mjs';
import { props } from './props.mjs';
import { pack } from './clay.mjs';
const all = [...cast(), ...props()], raw = pack(all), out = gzipSync(raw, { level: 9 });
writeFileSync(new URL('../../apps/peck-and-cover/models.bin.gz', import.meta.url), out);
for (const m of all) if (!/\d$/.test(m.name) || m.name.endsWith('0')) console.log(m.name.padEnd(9), m.pos.length, 'points', m.idx.length / 3, 'triangles');
console.log(all.length, 'models,', (raw.length / 1e6).toFixed(2), 'MB, packed', (out.length / 1e6).toFixed(2), 'MB');
