// Finds out whether a name is taken and what it really costs. Gives { is, cost, premium }, where `is` is:
// free, taken, held (not registered, but not for sale), maybe (nothing found, but nobody could confirm it) or unknown.
// `cost` is [first year, each year after] for that exact name, and is missing when Vercel didn't give a price.
import { REGISTRY } from './data.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

async function ask(url, stop, ms = 9000, more) {
  const limit = new AbortController(), end = () => limit.abort();
  const t = setTimeout(end, ms);
  stop?.addEventListener('abort', end);
  try { return await fetch(url, { signal: limit.signal, cache: 'no-store', referrerPolicy: 'no-referrer', ...more }); }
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

const dnsLane = lane(16, 8);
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

// Vercel sells names and lets anyone ask its prices, 200 names at a time, with no account:
// https://vercel.com/docs/domains/registrar-api
const SHOP = 'https://api.vercel.com/v1/registrar/', BATCH = 100;
let sold;
// The endings Vercel sells. It calls names on any other ending unavailable, which means nothing.
const endingsSold = () => sold ||= ask(SHOP + 'tlds/supported').then(async r => {
  if (!r.ok) throw 0;
  return new Set(await r.json());
}).catch(() => { sold = null; return null; });

// Vercel allows each connection a few thousand names every five minutes, then says how long to wait.
let rest = 0;
export const restUntil = () => rest > Date.now() ? rest : 0;

async function quoteBatch(names, stop) {
  for (let go = 0; go < 2 && !stop.aborted && !restUntil(); go++) {
    if (go) await wait(1500);
    try {
      // Sent as a form, because browsers ask permission before sending JSON and Vercel doesn't answer that.
      // The first name goes twice, because a form with one entry isn't read as a list.
      const body = new URLSearchParams([names[0], ...names].map(n => ['domains', n]));
      const r = await ask(SHOP + 'domains/search', stop, 20000, { method: 'POST', body });
      if (r.status === 429) {
        const secs = (await r.json().catch(() => null))?.retryAfter?.value;
        rest = Date.now() + (secs > 0 ? secs : 300) * 1000;
        break;
      }
      if (!r.ok) continue;
      return new Map((await r.json()).results.map(q => [q.domain, q]));
    } catch {}
  }
  return new Map();
}
// Asks for prices in full batches. A name joins the queue once it looks unowned, so none of Vercel's limit goes on names that are taken.
// Prices are remembered for an hour, for as long as the page is open. `fresh` asks again.
const known = new Map(), HOUR = 3600e3;
function quotes(count, stop, fresh) {
  let queue = [], left = count, last = Promise.resolve();
  const send = () => {
    const some = queue.splice(0, BATCH);
    last = last.then(async () => {
      const real = some.length ? await endingsSold() : null, names = real ? some.filter(q => real.has(q.end)).map(q => q.name) : [];
      const got = names.length && !stop.aborted ? await quoteBatch(names, stop) : new Map();
      for (const [name, q] of got) known.set(name, { q, at: Date.now() });
      for (const q of some) q.done(got.get(q.name) || null);
    });
  };
  // Every name is counted off once, whether or not it needs a price, so the last batch knows when to go.
  const off = () => { left--; while (queue.length >= BATCH || (!left && queue.length)) send(); };
  return {
    skip: off,
    price(name, end) {
      const old = !fresh && known.get(name);
      if (old && Date.now() - old.at < HOUR) { off(); return old.q; }
      return new Promise(done => { queue.push({ name, end, done }); off(); });
    },
  };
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
// `quick` believes Vercel when it says a name can't be bought, and doesn't ask the registry why.
// `fresh` asks for every price again, even one from a few minutes ago.
export function newRun(list, { quick, fresh } = {}) {
  const quit = new AbortController(), stop = quit.signal, down = {}, quote = quotes(list.length, stop, fresh);
  return {
    stop: () => quit.abort(),
    over: new Promise(done => stop.addEventListener('abort', done)),
    get stopped() { return stop.aborted; },
    async check(name, end) {
      const { ok, base } = await lookUpEnding(end);
      if (stop.aborted) return null;
      if (!ok) { quote.skip(); return { is: 'unknown' }; }
      const dns = await dnsLane(() => stop.aborted ? null : inDns(name, stop), stop);
      if (stop.aborted) return null;
      if (dns === 'yes') { quote.skip(); return { is: 'taken' }; }
      const q = await quote.price(name, end);
      if (stop.aborted) return null;
      if (quick && q && !q.available) return { is: 'taken' };
      if (quick && !q && restUntil()) return null;   // left for a later search, rather than sending hundreds to the registries
      if (q?.available) return { is: 'free', cost: [q.price / (q.years || 1), q.renewalPrice], premium: q.premium };
      const host = base && new URL(base).host;
      for (let go = 0; base && go < 3 && (down[host] || 0) < 4; go++) {
        if (go) await wait(700 * go);
        const status = await laneFor(base)(async () => stop.aborted ? null : (await ask(base + 'domain/' + name, stop)).status, stop);
        if (stop.aborted) return null;
        if (status === 200 || status === 404) { down[host] = 0; return { is: status === 200 ? 'taken' : q ? 'held' : 'free' }; }
        down[host] = (down[host] || 0) + 1;
      }
      return { is: q ? 'taken' : dns === 'no' ? 'maybe' : 'unknown' };
    },
  };
}
