// Headless balance check: a simple bot plays the demo village.
import { demoTown } from '../src/world';
import { Game, TOWERS, TowerKind, DAY_LEN } from '../src/game';
(globalThis as any).CSS = { supports: () => false };
for (const strategy of ['careful', 'medium', 'lazy']) {
  const w = demoTown();
  const roof = new Map(w.buildings.map(b => [b.id, b.height + (b.role === 'house' ? 2 : 0)]));
  const G = new Game(w, roof);
  const hq = w.buildings.filter(b => b.role === 'civic')[0];
  G.setHQ(hq.id);
  const log: string[] = [];
  let nightStart = { hp: 100 };
  G.log = (m) => { if (/Dawn|Night \d/.test(m)) log.push(m.slice(0, 60)); };
  const kinds: TowerKind[] = ['netter', 'flak', 'netter', 'jammer'];
  let k = 0, steps = 0;
  while (!G.over && steps < 200000) {
    steps++;
    if (G.phase === 'day') {
      for (const s of G.squads) if (s.task === 'idle' && s.d >= s.total) {
        const c = G.hqC;
        const cand = w.buildings.filter(b => !G.secured.has(b.id) && G.inZone(b.id) && !G.squads.some(q => q.target === b.id && q.task === 'secure'))
          .sort((a, b) => (G.roofH.get(b.id)! - G.roofH.get(a.id)!) * 3 + Math.hypot(a.c[0] - c[0], a.c[1] - c[1]) - Math.hypot(b.c[0] - c[0], b.c[1] - c[1]))[0];
        if (cand && (strategy === 'careful' || (strategy === 'medium' ? s === G.squads[0] && G.secured.size < 6 + G.night * 3 : G.secured.size < 4))) G.secure(s, cand.id);
      }
      const empty = [...G.secured].filter(id => !G.towers.has(id)).sort((a, b) => G.roofH.get(b)! - G.roofH.get(a)!);
      if (empty.length && (G.build(empty[0], kinds[k % 4]) || G.build(empty[0], 'netter'))) k++;
      else if (strategy !== 'lazy') for (const [id, t] of G.towers) if (G.upgrade(id)) break;
      if (G.hqHp < 70) G.repair();
      if (strategy === 'lazy' && G.t > 20) G.startNight();
      if (strategy === 'medium' && G.t > 80) G.startNight();
    }
    const wasDay = G.phase === 'day';
    G.step(0.05);
    if (wasDay && G.phase === 'night') nightStart = { hp: G.hqHp };
    if (!wasDay && G.phase === 'day') log.push(`  night ${G.night}: HQ ${nightStart.hp}→${G.hqHp} towers ${G.towers.size} lv ${[...G.towers.values()].map(t => t.level).join('')} scrap ${G.scrap} parts ${G.parts} squads ${G.squads.length} secured ${G.secured.size}`);
  }
  console.log(`== ${strategy}: ${G.over} on night ${G.night}, HQ ${G.hqHp}`);
  console.log(log.filter(l => l.startsWith('  ')).join('\n'));
}
void DAY_LEN;
