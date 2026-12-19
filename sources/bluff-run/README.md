# Bluff Run

Liar's dice as a roguelike, in a dim tavern full of animal regulars. Win tables of bluffing, spend chips on special dice, charms and tricks, and clear nine tables to win the run.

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
- `src/scene.js`: the tavern. Brick walls, a back bar of bottles, neon signs, one hanging lamp with drifting dust, and a felt-topped table with leather cups. Dice show their type, and the scene has roll and reveal animations. The camera sits in your seat while bidding and rises for reveals. Rendering pauses behind menus.
- `src/characters.js`: original low-poly animals built from Three.js shapes (8 species), with outfits (hats, eyewear, neckwear, jacket colours). They react to the game: they think, tap a bid, slam LIAR, down a hot-sauce shot when they lose a die, and cheer. Also covers portraits and the live preview in the character picker.
- `src/main.js`: screens, turn flow and input. Title, character picker, run map, bidding panel, the LIAR stamp, emotes, reveal, shop, payouts and results.
- `src/sfx.js`: synthesized sound effects (no audio files).
- `test/engine.test.mjs`: rules tests. `test/sim.mjs`: balance simulation. `test/play.e2e.mjs` and `test/look.mjs`: browser play-through and screenshots.

## Characters and emotes

- Pick your regular from 8 animals and dress them up. The look is saved on the phone and shown in the top bar.
- Opponents have fixed looks per name, and each boss has its own.
- The 😏 button sends a quick emote. Regulars sometimes answer back, and the copycat copies you. They also emote by themselves after big bids, wins and losses. Emotes are plain data (`EMOTES` keys), ready for pf-link multiplayer.

## Rules as built

- You start with 5 dice, 4 chips and 3 hearts. 1s are wild except at the Dealer's table.
- Losing a table costs a heart and you replay it. Run out of hearts and the run ends.
- Act bosses: The Dealer (no wild 1s), Madame Double (raises must add 2), The Shade (your 6s are hidden from you).
- AI players can see what types of dice you own, like jokers in Balatro, and judge bids with that in mind. Personalities change how readily they call Liar and how often they bluff.

## Balance

`node test/sim.mjs` plays a sensible bot in your seat. At the time of writing, it wins 74% of table 1 and 21% of table 9 with no upgrades. Whole runs are won about 1% of the time without shopping and about 28% of the time with simple shopping.
