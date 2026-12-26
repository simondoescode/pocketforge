// Runs the same job over many seeds on every core. In a script: const R = await spread(import.meta.url, 'job', 200, extra)
// calls the exported job(seed, ...extra) for seeds 1 to 200 and gives the answers back in order.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
export const main = isMainThread;
export async function spread(url, job, many, ...extra) {
  const n = Math.max(1, Math.min(cpus().length, many)), parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise((yes, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { url, job, many, extra, k, n } }); w.on('message', yes); w.on('error', no); })));
  return Array.from({ length: many }, (_, i) => parts[i % n][Math.floor(i / n)]);
}
if (!isMainThread && workerData?.job) (async () => { const { url, job, many, extra, k, n } = workerData, M = await import(url), out = []; for (let i = k; i < many; i += n) out.push(await M[job](i + 1, ...extra)); parentPort.postMessage(out); })();
