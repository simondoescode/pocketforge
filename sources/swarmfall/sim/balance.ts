// Headless balance check: bots play the demo village with the new HALO systems.
import { demoTown } from '../src/world';
import { Game, TowerKind, FireMode } from '../src/game';
(globalThis as any).CSS = { supports: () => false };
type Strat = { name: string; secureMax: (n: number) => number; mode: FireMode; radio: boolean; early: number };
const strats: Strat[] = [
  { name: 'careful', secureMax: n => 10 + n * 6, mode: 'return', radio: true, early: 999 },
  { name: 'medium', secureMax: n => 6 + n * 3, mode: 'free', radio: true, early: 80 },
  { name: 'lazy', secureMax: () => 4, mode: 'free', radio: false, early: 20 },
];
for (const st of strats) for (let run = 0; run < 2; run++) {
  const w = demoTown();
  const roof = new Map(w.buildings.map(b => [b.id, b.height + (b.role === 'house' ? 2 : 0)]));
  const G = new Game(w, roof);
  G.setHQ(w.buildings.filter(b => b.role === 'civic')[0].id);
  const lines: string[] = [];
  let found = 0, deaths = 0;
  G.log = m => { if (/HALO has found/.test(m)) found++; if (/was killed/.test(m)) deaths++; };
  const kinds: TowerKind[] = ['netter', 'flak', 'netter', 'jammer'];
  let k = 0, steps = 0, hp0 = 100;
  while (!G.over && steps < 400000) {
    steps++;
    if (G.phase === 'day') {
      for (const s of G.squads) if (s.task === 'idle' && s.d >= s.total && s.inside == null && G.secured.size < st.secureMax(G.night)) {
        const c = G.hqC;
        const cand = w.buildings.filter(b => !G.secured.has(b.id) && !G.ruined.has(b.id) && G.inZone(b.id) && !G.squads.some(q => q.target === b.id && q.task === 'secure'))
          .sort((a, b) => Math.hypot(a.c[0] - c[0], a.c[1] - c[1]) - Math.hypot(b.c[0] - c[0], b.c[1] - c[1]))[0];
        if (cand) G.secure(s, cand.id);
      }
      const empty = [...G.secured].filter(id => !G.towers.has(id)).sort((a, b) => G.roofH.get(b)! - G.roofH.get(a)!);
      if (empty.length && (G.build(empty[0], kinds[k % 4]) || G.build(empty[0], 'netter'))) { k++; G.allModes(st.mode); }
      else if (st.name !== 'lazy') for (const id of G.towers.keys()) if (G.upgrade(id)) break;
      for (const id of G.secured) if (G.bhp.get(id)!.hp < G.bhp.get(id)!.max * 0.6) G.repair(id);
      if (st.radio && G.scrap > 90 && G.radioCalls === 0) G.radio();
      for (const s of G.squads) if (s.members.some(m => m.hp < 60)) G.heal(s);
      if (G.t > st.early) G.startNight();
    }
    const wasDay = G.phase === 'day';
    G.step(0.05);
    if (wasDay && G.phase === 'night') hp0 = Math.round(G.hqHp());
    if (!wasDay && G.phase === 'day') lines.push(`  n${G.night}: HQ ${hp0}→${Math.round(G.hqHp())} towers ${G.towers.size} secured ${G.secured.size} ruined ${G.ruined.size} found ${G.confirmed.size} people ${G.people()} squads ${G.squads.length} scrap ${G.scrap}`);
  }
  console.log(`== ${st.name}#${run}: ${G.over} night ${G.night} HQ ${Math.round(G.hqHp())}% deaths ${deaths} found-events ${found}`);
  if (run === 0) console.log(lines.join('\n'));
}
