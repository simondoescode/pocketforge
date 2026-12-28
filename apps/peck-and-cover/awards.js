// Awards look at a finished round (r) and the running totals (s). Each is won once.
export const AWARDS = [
  { id: 'first', name: 'First cork', how: 'Finish a round', won: r => r.hits > 0 },
  { id: 'gold', name: 'Golden touch', how: 'Hit 10 in a row', won: r => r.best >= 10 },
  { id: 'steady', name: 'Steady hand', how: 'Hit 20 in a row', won: r => r.best >= 20 },
  { id: 'far', name: 'Long shot', how: 'Hit 8 high flyers in a round', won: r => (r.tally.flyer || 0) >= 8 },
  { id: 'peek', name: 'Peekaboo', how: 'Hit 8 peekers in a round', won: r => (r.tally.peeker || 0) >= 8 },
  { id: 'nosy', name: 'Personal space', how: 'Hit both nosy hens in a round', won: r => (r.tally.nosy || 0) >= 2 },
  { id: 'balloon', name: 'Down to earth', how: 'Bring down the bedsheet balloon', won: r => (r.tally.balloon || 0) >= 1 },
  { id: 'ghost', name: 'Ghost story', how: 'Hit the haunted sheepdog', won: r => (r.tally.ghost || 0) >= 1 },
  { id: 'kind', name: 'Good dog', how: 'Pass 450 points without upsetting the sheepdog', won: r => r.score >= 450 && !r.tally.dog },
  { id: 'show', name: 'Talent scout', how: 'Find all five secrets in one round', won: r => r.found.length === 5 },
  { id: 'sharp', name: 'Sharp', how: 'Hit with 9 shots in 10, firing at least 30', won: r => r.shots >= 30 && r.hits / r.shots >= 0.9 },
  { id: 'days', name: 'Regular', how: 'Play Today three days running', won: (r, s) => s.today.run >= 3 },
  { id: 'duel', name: 'Best in show', how: 'Win a duel', won: (r, s) => s.duels > 0 }
];
