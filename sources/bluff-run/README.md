# Bluff Run

Liar's dice as a roguelike, on a 3D felt table. Win tables of bluffing, spend chips on special dice, charms and tricks, and clear nine tables to win the run.

Plain JavaScript, Three.js and Vite. The built game lives in `apps/bluff-run/`, so edit here and repack.

```
npm install
npm run dev                      # play locally
npm test                         # rules tests + balance simulation
npm run test:play                # build, then play in headless Chrome with screenshots
node scripts/forge-pack.mjs ../.. v2   # rebuild apps/bluff-run/ with cache version v2
```

Open the dev or built page with `?fast` for quick AI turns (used by the tests).

## Files

- `src/engine.js`: all the rules, with no DOM or Three.js. Dice types, bids, challenges, charms, tricks, bosses, the shop, the run and the AI. Uses a seeded RNG, so multiplayer can run the same engine on every phone.
- `src/scene.js`: the 3D table. Felt, leather cups, rounded dice with pixel pip textures per type, roll and reveal animations, and a CRT pass. It renders at reduced resolution for the pixel look.
- `src/main.js`: screens, turn flow and input. Title, run map, bidding panel, reveal, shop, payouts and results.
- `src/sfx.js`: synthesized sound effects (no audio files).
- `test/engine.test.mjs`: rules tests. `test/sim.mjs`: balance simulation. `test/play.e2e.mjs` and `test/look.mjs`: browser play-through and screenshots.

## Rules as built

- You start with 5 dice, 4 chips and 3 hearts. 1s are wild except at the Dealer's table.
- Losing a table costs a heart and you replay it. Run out of hearts and the run ends.
- Act bosses: The Dealer (no wild 1s), Madame Double (raises must add 2), The Shade (your 6s are hidden from you).
- AI players can see what types of dice you own, like jokers in Balatro, and judge bids with that in mind. Personalities change how readily they call Liar and how often they bluff.

## Balance

`node test/sim.mjs` plays a sensible bot in your seat. At the time of writing, it wins 74% of table 1 and 21% of table 9 with no upgrades. Whole runs are won about 1% of the time without shopping and about 28% of the time with simple shopping.
