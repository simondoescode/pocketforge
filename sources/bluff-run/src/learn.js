// Bluff Run: "Learn to play", a practice table before table 1. One opponent (Moss), 3 dice each,
// scripted rolls for the first two rounds, coach bubbles at each step, and nothing at risk.
// main.js runs the table as usual and calls the hooks below at each step.
import { Table, makeDie, expectedCount, pAtLeast, faceWord } from './engine.js';
import { coach, clearCoach } from './hints.js';

export const LEARNED = 'bluff-run-learned';

// Round 1: you hold two 5s and a wild 1, Moss holds one 5, so there are exactly four 5s.
// Round 2: Moss opens with a big bluff on 6s, a face you have none of.
const SCRIPT = [
  { starter: 'you', faces: { you: [5, 5, 1], moss: [5, 3, 2] } },
  { starter: 'moss', faces: { you: [2, 4, 4], moss: [6, 3, 2] } }
];

const words = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);

/** ui: { faceSvg, showScreen, on, abort, FAST }. after(): where to go when the lesson ends or is skipped. */
export function createLearn(ui, { after, replay = false }) {
  const { faceSvg } = ui;
  const F = (f, s = 20) => `<span class="ic">${faceSvg(f, s)}</span>`;
  let t = null, firstFree = true, done = false;
  const skipBtn = ['skip', 'Skip tutorial', 'link'];
  const say = (html, buttons = [skipBtn], opts) => coach(html, buttons, opts).then(a => { if (a === 'skip') skip(); return a; });

  /** "two 5s and a 1 (wild)" for the dice you can see. */
  function describeMine(face) {
    const h = t.human, wild = t.rules.wild && face !== 1;
    const exact = h.dice.filter(d => d.face === face).length, ones = wild ? h.dice.filter(d => d.face === 1).length : 0;
    const bits = [];
    if (exact) bits.push(`${words(exact)} ${exact === 1 ? face : face + 's'}`);
    if (ones) bits.push(`${ones === 1 ? 'a 1' : words(ones) + ' 1s'} (wild)`);
    return bits.length ? bits.join(' and ') : `no ${face}s and no 1s`;
  }

  function skip() {
    if (done) return; done = true;
    try { localStorage.setItem(LEARNED, '1'); } catch {}
    clearCoach(); ui.abort(); after();
  }

  return {
    get active() { return !done; },
    skip,

    makeTable() {
      t = new Table({
        players: [
          { id: 'you', name: 'You', human: true, dice: [makeDie(), makeDie(), makeDie()], charms: [] },
          { id: 'moss', name: 'Moss', personality: 'rookie', dice: [makeDie(), makeDie(), makeDie()] }
        ],
        rules: { wild: true, noSpot: true }, R: ui.R, starter: 0, script: SCRIPT
      });
      t.learning = true;
      return t;
    },

    onRollPrompt() {
      if (t.round === 1) say(`Welcome to the tavern! Everyone shakes their dice under a cup. Tap <b>Roll</b>.`);
      else if (t.round === 2) say(`New round, fresh dice. Moss opens this time. Tap <b>Roll</b>.`);
      else clearCoach();
    },

    async afterRoll() {
      if (t.round !== 1) return;
      await say(`These are <b>your dice</b>, on the table and below. Only you can see them. Moss has ${words(t.players[1].dice.length)} dice hidden under that cup, and can't see yours either.`,
        [['next', 'Next ›', 'btn small'], skipBtn], { top: true });
    },

    /** Preset the picker for the scripted opening bid. */
    humanPick() {
      if (t.round === 1 && !t.bid) return { count: 3, face: 5 };
      return null;
    },

    onHumanTurn() {
      const b = t.bid;
      if (t.round === 1 && !b) {
        return say(`Bid how many ${F(5)} are under <b>ALL</b> the cups together, yours and Moss's. <b>1s are wild</b> and count as any face. You hold ${describeMine(5)}, so <b>3 × 5</b> is safe. Tap <b>Bid</b>.`);
      }
      if (b && b.by !== 'you' && t.round <= 2) {
        const e = expectedCount(t, b.face, 'you'), need = b.count - e.mine;
        const who = b.by === 'moss' ? 'Moss' : b.by;
        const head = `${who} bid <b>${b.count} × ${b.face}</b>. You see ${describeMine(b.face)}`;
        if (need <= 0) return say(`${head}, so the bid is already true. Don't call LIAR: raise instead.`);
        if (need > e.hidden) return say(`${head}. ${who} only has ${words(e.hidden)} ${e.hidden === 1 ? 'die' : 'dice'}, so ${b.count} is impossible. Call <b>LIAR</b>!`);
        const odds = Math.round(100 * pAtLeast(e.hidden, need, t.rules.wild && b.face !== 1 ? 1 / 3 : 1 / 6));
        if (t.round === 1) return say(`${head}, so you need <b>${need} more</b> from ${who}'s ${words(e.hidden)} dice. Liar or raise?<br><span class="soft">Each hidden die is a ${b.face} or a 1 about a third of the time. Raising means more dice, or the same count of a higher face.</span>`);
        return say(`${head}, so all ${words(need)} would have to be under ${who}'s cup. <b>Expected on table: ~${Math.round(e.expected)}</b>, and the odds of ${b.count}+ are only about ${odds}%. That smells like a bluff: call <b>LIAR</b>!`);
      }
      if (t.round >= 3 && firstFree) {
        firstFree = false;
        return say(`You're on your own now. Check <b>You have</b> and <b>Expected on table</b> before each bid.`, [['ok', 'Got it', 'btn small'], skipBtn], { quiet: true });
      }
      clearCoach();
    },

    /** Moss's scripted moves. Anything off-script falls back to the normal AI. */
    aiAction() {
      const b = t.bid;
      if (t.round === 1 && b && b.by === 'you' && !t.checkBid(4, 5)) return { action: 'bid', count: 4, face: 5 };
      if (t.round === 2 && !b) return { action: 'bid', count: 3, face: 6 };
      return null;
    },
    onAiTurn() { if (t.round <= 2) say(`Moss's turn: bid higher, or call you a liar…`, [skipBtn], { quiet: true, top: true }); },

    afterReveal(res) {
      if (t.round > 2 && !t.over) return;
      const youLost = res.losers.includes('you'), youCalled = res.caller === 'you';
      const { count, face } = res.bid;
      let lesson;
      if (youCalled && !youLost) lesson = `The bid was a lie, so the <b>bidder</b> loses a die. LIAR pays off when a bid needs more than the hidden dice are likely to have.`;
      else if (youCalled) {
        const hidden = t.players[1].dice.length; // Moss didn't lose a die this round
        const need = count - (res.perPlayer.find(p => p.id === 'you')?.n || 0);
        const odds = Math.round(100 * pAtLeast(hidden, need, 1 / 3));
        lesson = `The bid was true, so the <b>caller</b> loses a die. Moss only needed ${words(need)} from ${words(hidden)} dice, which happens about ${odds}% of the time, so LIAR was a gamble.`;
      } else if (youLost) lesson = `Moss called LIAR and there weren't ${count} ${faceWord(face, count)}, so <b>you</b> lose a die. Bid close to what you see plus about a third of the hidden dice.`;
      else lesson = `Your bid was true, so Moss loses a die for calling LIAR.`;
      if (t.over) lesson += ` That's the table!`;
      else lesson += ` Lose all your dice and you're out.`;
      // Shown in the result panel, so the glowing dice on the table stay in view.
      const next = document.querySelector('#panel .result #next');
      if (!next) return;
      next.insertAdjacentHTML('beforebegin', `<div class="lesson"><span>🍺</span><div>${lesson} <button class="link" id="learn-skip">Skip tutorial</button></div></div>`);
      ui.on('#learn-skip', skip);
    },

    finish(won) {
      if (done) return; done = true;
      try { localStorage.setItem(LEARNED, '1'); } catch {}
      clearCoach();
      ui.showScreen(`<div class="logo" style="font-size:72px;margin-top:20px">YOU’RE<br><span>READY</span></div>
        <p style="text-align:center;color:var(--soft);margin:0">${won ? 'You beat Moss.' : 'Moss won this time. No harm done: it was practice.'}</p>
        <div class="card">
          <p><b>Bid</b> how many of one face are under <b>all</b> the cups. 1s are wild.</p>
          <p>Next player <b>raises</b> (more dice, or a higher face) or calls <b style="color:var(--red)">LIAR</b>.</p>
          <p>Wrong side loses a die. Lose them all and you’re out.</p>
          <p><b>Watch them.</b> The regulars can’t help giving things away after a bid. One habit is their <b>tell</b>. Not sure? <b>Stare</b> at them.</p>
          <p>In a run you start with <b>5 dice</b> and <b>3 hearts</b>. Lose a table, lose a heart, and you can retry it.</p>
        </div>
        <button class="btn" id="go">${replay ? 'Back to the title' : 'Start the run'}</button>
        ${replay ? '' : '<button class="link" id="again">Practise again</button>'}`);
      ui.on('#go', after);
      ui.on('#again', () => ui.again());
    }
  };
}
