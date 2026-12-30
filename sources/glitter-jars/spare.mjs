// Writes the 50 checked boards that ship with the game, in case dealing falls behind: seven for each of waves 1 to 6, and eight for wave 7 and on.
import { make, mix, wave } from '../../apps/glitter-jars/deal.js';
for (let w = 1; w <= 7; w++) console.log('  [' + Array.from({ length: w < 7 ? 7 : 8 }, (_, i) => `'${make(mix(w, i, 31), wave(w)).code}'`).join(', ') + '],');
