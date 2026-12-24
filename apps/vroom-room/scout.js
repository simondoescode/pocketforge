// Drives surprise tracks in the background, so the game never has to stop and wait for the robot.
import { fair } from './robot.js';
onmessage = e => { const { id, mode, seed, more } = e.data; postMessage({ id, spec: fair(mode, seed, more) }); };
