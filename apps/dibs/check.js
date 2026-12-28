// Finds out whether a name is taken. Answers: free, taken, maybe (nothing found, but the registry couldn't confirm it), unknown.
import { REGISTRY } from './data.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

async function ask(url, stop, ms = 9000) {
  const limit = new AbortController(), end = () => limit.abort();
  const t = setTimeout(end, ms);
  stop?.addEventListener('abort', end);
  try { return await fetch(url, { signal: limit.signal, cache: 'no-store', referrerPolicy: 'no-referrer' }); }
  finally { clearTimeout(t); stop?.removeEventListener('abort', end); }
}

// Lets `width` jobs run at once and starts them at least `gap` ms apart.
function lane(width, gap) {
  const line = [];
  let busy = 0, next = 0;
  const pump = () => {
    while (busy < width && line.length) {
      const { job, done, stop } = line.shift();
      if (stop?.aborted) { done(null); continue; }   // a stopped search leaves the queue at once
      const at = Math.max(Date.now(), next);
      busy++; next = at + gap;
      wait(at - Date.now()).then(job).then(done, () => done(null)).finally(() => { busy--; pump(); });
    }
  };
  return (job, stop) => new Promise(done => { line.push({ job, done, stop }); pump(); });
}

const dnsLane = lane(8, 25);
const lanes = {};
const laneFor = base => lanes[new URL(base).host] ||= lane(2, 250);

// Is the name set up in the internet's address book? 'yes', 'no', or null when we can't tell.
async function inDns(name, stop) {
  try {
    const r = await ask('https://dns.google/resolve?type=NS&name=' + encodeURIComponent(name), stop);
    if (!r.ok) return null;
    const j = await r.json();
    if (j.Status === 0 && j.Answer?.some(a => a.type === 2 && a.name.replace(/\.$/, '').toLowerCase() === name)) return 'yes';
    return j.Status === 3 ? 'no' : null;
  } catch { return null; }
}

// For endings that aren't in data.js. Gives { ok, base }, where ok is false if there is no such ending, or null if we couldn't tell.
const endings = {};
let iana;
export function lookUpEnding(end) {
  if (REGISTRY[end]) return Promise.resolve({ ok: true, base: REGISTRY[end] });
  return endings[end] ||= (async () => {
    const real = await inDns(end);
    if (real !== 'yes') { delete endings[end]; return { ok: real === 'no' ? false : null }; }
    iana ||= ask('https://data.iana.org/rdap/dns.json').then(r => r.json()).catch(() => { iana = null; return null; });
    const hit = (await iana)?.services.find(s => s[0].includes(end));
    return { ok: true, base: hit?.[1].find(u => u.startsWith('https:')) };
  })();
}

// One search. `down` counts failures in a row per registry, so one that isn't answering doesn't hold everything up.
export function newRun() {
  const quit = new AbortController(), stop = quit.signal, down = {};
  return {
    stop: () => quit.abort(),
    over: new Promise(done => stop.addEventListener('abort', done)),
    get stopped() { return stop.aborted; },
    async check(name, end) {
      const { ok, base } = await lookUpEnding(end);
      if (stop.aborted) return null;
      if (!ok) return 'unknown';
      const dns = await dnsLane(() => stop.aborted ? null : inDns(name, stop), stop);
      if (stop.aborted) return null;
      if (dns === 'yes') return 'taken';
      const host = base && new URL(base).host;
      for (let go = 0; base && go < 3 && (down[host] || 0) < 4; go++) {
        if (go) await wait(700 * go);
        const status = await laneFor(base)(async () => stop.aborted ? null : (await ask(base + 'domain/' + name, stop)).status, stop);
        if (stop.aborted) return null;
        if (status === 200 || status === 404) { down[host] = 0; return status === 200 ? 'taken' : 'free'; }
        down[host] = (down[host] || 0) + 1;
      }
      return dns === 'no' ? 'maybe' : 'unknown';
    },
  };
}
