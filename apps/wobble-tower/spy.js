// The wrecker's side of the screen: six buttons and a bar of power that fills by itself. One tap sets most tricks off. The
// pigeon and the shoe want to know where, so those take a second tap, on the tower.
import { RULES, SABOTAGE, TRICKS } from './rules.js';
import { trickIcon } from './look.js';
const $ = id => document.getElementById(id);

export class Spy {
  // on: { strike(message) }
  constructor(stage, on) {
    this.stage = stage; this.on = on; this.trick = ''; this.key = ''; this.quick = false;
    $('spyTricks').replaceChildren(...TRICKS.map(k => { const d = SABOTAGE[k], b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.innerHTML = `<img src="${trickIcon(k)}" alt=""><b>${d.name.split(' ')[0]}</b><span class="cost">${'<i></i>'.repeat(d.cost)}</span>`; b.setAttribute('aria-label', `${d.name}. ${d.what}. Costs ${d.cost}`); b.onpointerdown = e => { e.preventDefault(); this.press(k); }; b.onclick = e => { if (!e.detail) this.press(k); }; return b; }));
    $('spyPower').replaceChildren(...Array.from({ length: RULES.most }, () => { const i = document.createElement('i'); i.append(document.createElement('i')); return i; }));
  }
  // quick is for one shared phone, where the tower is under somebody else's finger, so everything aims itself.
  press(k) { if (!this.M?.can(this.i, k)) return; if (SABOTAGE[k].aim && !this.quick) { this.trick = this.trick === k ? '' : k; this.key = ''; return; } this.fire(k); }
  tap(px, py) { if (!this.trick) return false; const [x, y] = this.stage.toWorld(px, py); this.fire(this.trick, Math.max(-2.6, Math.min(2.6, x)) || 0.01, Math.max(0.6, y)); return true; }
  fire(kind, x = 0, y = 0) { this.trick = ''; this.key = ''; this.on.strike({ k: 'strike', kind, x, y }); }
  reset() { this.trick = ''; this.key = ''; this.M = null; }
  // Once a frame, while somebody else is building. i is who strikes.
  frame(M, i) {
    this.M = M; this.i = i; const S = M.S, p = S.players[i]; if (this.trick && !M.open) this.trick = ''; [...$('spyPower').children].forEach((q, n) => { q.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, p.power - n))})`; });
    const key = [this.trick, this.quick, M.open, S.phase, ...TRICKS.map(k => M.can(i, k))].join(); if (key === this.key) return; this.key = key;
    $('spyBig').textContent = !M.open ? S.phase === 'build' ? 'Hands off! Last 3 seconds' : 'Get ready to wreck it' : this.trick ? 'Tap where you want it' : `Wreck ${S.players[S.who].name}’s tower!`;
    $('spy').classList.toggle('now', M.open); $('spy').classList.toggle('thin', this.quick); for (const b of $('spyTricks').children) { b.disabled = !M.can(i, b.dataset.k); b.setAttribute('aria-pressed', this.trick === b.dataset.k); }
  }
}
