// Bluff Run: the helpers that make each turn explain itself. Used by the solo table (main.js),
// the tutorial (learn.js) and the dice view at a table with friends (multi.js).
import { expectedCount, dieCount } from './engine.js';

const $ = s => document.querySelector(s);
const fmt = x => (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, '');
const plural = (n, one, many) => (n === 1 ? one : many);

/* ------------------------------------------------------------ the bidding panel */

/** Which of my dice count toward `face` (matching faces and wild 1s). Hidden sixes never light up. */
export function countingDice(t, me, face) {
  if (face == null || !me) return me?.dice.map(() => false) || [];
  return me.dice.map(d => !(me.human && t.isHidden(d)) && dieCount(d, me.dice, face, t.rules.wild) > 0);
}

/**
 * The hint under the bid: how many you have of the face in focus, and what to expect on the table.
 * With a bid in focus it also says how many more the bid needs from the hidden dice.
 */
export function hintHtml(t, meId, face, { bid = null, faceSvg, odds = true }) {
  if (face == null) return '';
  const e = expectedCount(t, face, meId);
  const have = e.mine + e.seen;
  const haveTxt = `You have <b>${e.mine}</b> ${faceSvg(face, 18)}${e.seen ? ` <span style="opacity:.8">(+${e.seen} peeked)</span>` : ''}`;
  const exp = odds ? `Expected on table <b>~${fmt(e.expected)}</b>` : `<b>${t.totalDice()}</b> dice on the table`;
  if (bid && bid.face === face) {
    const need = bid.count - have;
    const needTxt = need <= 0 ? '<span class="good">the bid is already true from what you see</span>'
      : `bid needs <b>${need}</b> more from ${e.hidden} hidden ${plural(e.hidden, 'die', 'dice')}`;
    return `<div class="hint">${haveTxt} · ${needTxt}<br>${exp}</div>`;
  }
  return `<div class="hint">${haveTxt} · ${exp}</div>`;
}

/** A sensible opening bid: what you hold of your best face, plus half of what the hidden dice should add. */
export function openingPick(t, meId) {
  const fs = t.faces();
  let best = null;
  for (const f of fs) {
    const e = expectedCount(t, f, meId);
    if (!best || e.mine > best.mine || (e.mine === best.mine && f > best.face)) best = { face: f, mine: e.mine, extra: e.expected - e.mine - e.seen };
  }
  return { count: Math.max(1, best.mine + Math.floor(best.extra * 0.5)), face: best.face };
}

/** The two quick raises from the current bid. Each is null when it isn't legal. */
export function quickRaises(t) {
  const b = t.bid; if (!b) return { more: null, higher: null };
  const step = t.rules.raiseTwo || t.frozen ? 2 : 1;
  // At the Weathercock's table a raise has to change face, so offer your next best one.
  const swap = t.rules.changeFace && t.human ? t.faces().filter(f => f !== b.face).sort((x, y) => expectedCount(t, y, t.human.id).expected - expectedCount(t, x, t.human.id).expected)[0] : null;
  const more = { count: b.count + step, face: swap ?? b.face };
  const hf = t.faces().find(f => f > b.face);
  const higher = hf && step === 1 ? { count: b.count, face: hf } : null;
  return { more: t.checkBid(more.count, more.face) ? null : more, higher: higher && !t.checkBid(higher.count, higher.face) ? higher : null };
}

/* ------------------------------------------------------------ bid history and turn order */

/** The strip above the panel: this round's bids in order, and who plays next. */
export function stripHtml(t, meId, { faceSvg, cards = false } = {}) {
  if (!t || !t.players?.length) return '';
  const name = p => (p.id === meId ? 'You' : p.name);
  const byId = id => t.players.find(p => p.id === id);
  let hist = '';
  const judged = t.phase === 'reveal' && !cards;
  if (!cards) {
    const bids = (t.bids || []).slice(-6);
    const more = (t.bids || []).length - bids.length;
    hist = `<div class="hist">${bids.length ? (more ? '<span class="more">…</span>' : '') + bids.map((b, i) =>
      `<span class="hb ${b.by === meId ? 'mine' : ''} ${i === bids.length - 1 ? 'last' : ''} ${judged && b.total != null ? (b.total < b.count ? 'lie' : 'true') : ''}">${judged && b.total != null ? (b.total < b.count ? '🤥 ' : '✓ ') : ''}${b.swear ? '🤞' : ''}${name(byId(b.by) || { id: b.by, name: b.by })} <b>${b.count}×</b>${faceSvg(b.face, 16)}</span>`).join('<i>›</i>')
      : '<span class="none">No bids yet this round</span>'}</div>`;
  }
  // Turn order, starting with you, then round the table.
  const n = t.players.length, start = Math.max(0, t.players.findIndex(p => p.id === meId));
  const ring = Array.from({ length: n }, (_, k) => t.players[(start + k) % n]).filter(p => !p.out);
  const cur = t.phase === 'bidding' ? t.players[t.turn]?.id : null;
  const order = judged ? '' : `<div class="order"><span class="lbl">Turn</span>${ring.map(p =>
    `<span class="op ${p.id === cur ? 'now' : ''}">${p.id === cur ? '▶ ' : ''}${name(p)}</span>`).join('<i>→</i>')}</div>`;
  return hist + order;
}

/* ------------------------------------------------------------ the reveal */

/**
 * The reveal in words: everyone's count, and one sentence on why the loser lost.
 * res: { kind, caller, bidder, bid, total, correct, losers, gainer, saved, perPlayer }
 */
export function revealText(res, { meId, nameOf, faceSvg, wild }) {
  const nm = id => (id === meId ? 'You' : nameOf(id));
  const is = (id, you, they) => (id === meId ? you : they);
  const { count, face } = res.bid;
  const parts = (res.perPlayer || []).map(p => `${nm(p.id)} <b>${p.n}</b>`).join(' · ');
  const counts = `${parts} = <b>${res.total}</b> × ${faceSvg(face, 20)} <span style="opacity:.75">(bid ${count}${wild ? ', 1s wild' : ''})</span>`;
  const caller = nm(res.caller), bidder = nm(res.bidder);
  const mid = id => (id === meId ? 'you' : nameOf(id));
  const cost = id => (res.lost?.filter(x => x.pid === id).length || 1);
  const lose = id => `${is(id, 'lose', 'loses')} ${cost(id) > 1 ? 'two dice' : 'a die'}`;
  let why;
  if (res.kind === 'liar') {
    why = res.correct
      ? `${bidder} bid ${count}, but there ${res.total === 1 ? 'was' : 'were'} only ${res.total}. The bid was a lie, so ${mid(res.bidder)} ${lose(res.bidder)}.`
      : `There ${res.total === 1 ? 'was' : 'were'} ${res.total}, so the bid of ${count} was true. ${caller} called LIAR wrongly and ${lose(res.caller)}.`;
  } else {
    why = res.correct
      ? `Exactly ${count}! ${caller} called it spot on${res.gainer ? ` and ${is(res.gainer, 'win', 'wins')} a die back` : ''}.`
      : `${caller} called spot on, but there ${res.total === 1 ? 'was' : 'were'} ${res.total}, not exactly ${count}, so ${mid(res.caller)} ${lose(res.caller)}.`;
  }
  if (res.sworn && res.kind === 'liar') why = `${bidder} swore on it. ` + why;
  if (res.saved) why = why.replace(/ (lose|loses) (a die|two dice)\.$/, ' would lose a die, but Thick Skin saved it.');
  return { counts, why };
}

/* ------------------------------------------------------------ coach bubbles and one-time tips */

let coachQueue = [], coachEl = null;

/**
 * A speech bubble from the barkeep, above the panel. Resolves with the id of the button tapped
 * (or 'closed' if something else closed it). buttons: [[id, label, cls]]
 */
export function coach(html, buttons = [['ok', 'Got it', 'btn small']], { quiet = false, top = false } = {}) {
  closeCoach();
  return new Promise(res => {
    const el = document.createElement('div');
    el.id = 'coach'; el.className = 'coach' + (quiet ? ' quiet' : '') + (top ? ' top' : '');
    el.innerHTML = `<div class="who">🍺</div><div class="body"><div class="txt">${html}</div>${buttons.length ? `<div class="row">${buttons.map(([id, label, cls]) => `<button data-co="${id}" class="${cls || 'btn small'}">${label}</button>`).join('')}</div>` : ''}</div>`;
    document.body.appendChild(el);
    coachEl = { el, res };
    for (const b of el.querySelectorAll('[data-co]')) b.onclick = () => { closeCoach(b.dataset.co); };
  });
}
export function closeCoach(answer = 'closed') {
  if (!coachEl) return;
  const { el, res } = coachEl; coachEl = null;
  el.remove(); res(answer);
  if (answer !== 'closed' && coachQueue.length) { const [h] = coachQueue.shift(); coach(h); }
}
export function clearCoach() { coachQueue = []; closeCoach(); }
export const coachOpen = () => !!coachEl;

const TIPS = 'bluff-run-tips';
const seenTips = () => { try { return JSON.parse(localStorage.getItem(TIPS) || '{}'); } catch { return {}; } };
/** Show a tip once per phone. Waits its turn if another bubble is up. */
export function tipOnce(key, html) {
  const seen = seenTips(); if (seen[key]) return false;
  seen[key] = 1; try { localStorage.setItem(TIPS, JSON.stringify(seen)); } catch {}
  if (coachEl) coachQueue.push([html]); else coach(html);
  return true;
}
