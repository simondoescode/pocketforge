// Deals and solves away from the screen, so nothing stutters.
import * as D from './deal.js';
export const jobs = {
  endless: D.endless, daily: D.daily,
  solve: (caps, jars) => D.solve(caps, jars, 40000),
  // The latest of these positions that can still be won. Once a board is lost it stays lost, so halving finds it.
  rewind(caps, list) {
    let lo = 0, hi = list.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (D.solve(caps, list[mid], 40000).path) lo = mid; else hi = mid - 1; }
    return lo;
  }
};
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => {
  const { id, job, args } = e.data;
  try { postMessage({ id, ok: jobs[job](...args) }); } catch (x) { postMessage({ id, bad: String(x) }); }
};
