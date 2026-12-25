# Bluff Run

Liar's dice as a roguelike, in a dim tavern full of animal regulars. Learn each regular's tell, stare them down, build a reputation and spend it on a big lie. Win tables, spend chips on special dice, charms and tricks, and clear nine tables to win the run.

Plain JavaScript, Three.js and Vite. The built game lives in `apps/bluff-run/`, so edit here and repack.

```
npm install
npm run dev                      # play locally
npm test                         # rules, cards and match tests + balance simulation
npm run test:multi               # two tabs pair through the lobby and play dice, then cards, then the real-speed LIAR check
npm run test:cards               # solo card table in headless Chrome, then the real-speed LIAR check
npm run test:play                # build, play in headless Chrome with screenshots, the tutorial, and the real-speed LIAR check
node test/nerve.e2e.mjs /tmp/shots 1200 720   # stare, swear, pause, back button, mid-table save, at any screen size
node scripts/forge-pack.mjs ../.. v9   # rebuild apps/bluff-run/ with cache version v9
```

Open the dev or built page with `?fast` for quick AI turns (used by most tests). `test/liar.e2e.mjs` and `test/learn.e2e.mjs` run at real speed on purpose: they catch the next round starting under a reveal, which `?fast` hides.

## Files

- `src/engine.js`: all the rules, with no DOM or Three.js. Dice types, bids, challenges, charms, tricks, bosses, the shop, the run and the AI. Uses a seeded RNG, so multiplayer can run the same engine on every phone.
- `src/scene.js`: the tavern. Brick walls, a back bar of bottles, neon signs, one hanging lamp with drifting dust, and a felt-topped table with leather cups. Dice show their type, and the scene has roll and reveal animations. The camera sits in your seat while bidding, closes in for calls and stares, and rises for reveals. In Auto, `watchSpeed` lowers the picture detail when frames run slow and remembers it (`bluff-run-gfx`). Rendering pauses behind menus.
- `src/characters.js`: original low-poly animals built from Three.js shapes (11 species), with outfits (hats, eyewear, neckwear, jacket colours). They react to the game: they think, tap a bid, slam LIAR, down a hot-sauce shot when they lose a die, and cheer. Faces have brows, mouths and eyes that follow the play (`feel`, `lookTo`), and `tic` plays a mannerism. Still parts are merged by `bake` to keep draw calls low. Also covers portraits and the live preview in the character picker.
- `src/learn.js`: "Learn to play", the practice table: one opponent, 3 dice each, two scripted rounds with coach bubbles, nothing at risk.
- `src/hints.js`: what makes each turn explain itself: "You have N" and "Expected on table", the quick raises, the bid history and turn-order strip, the reveal sentence, coach bubbles and one-time tips. Shared by the solo table, the tutorial and the dice view with friends.
- `src/main.js`: screens, turn flow and input. Title, character picker, run map, bidding panel, the LIAR stamp, emotes, reveal, shop, payouts and results.
- `src/cards.js`: the card mode rules and AI. Everyone gets 5 cards from 6 Kings, 6 Queens, 6 Aces and 2 Jokers, and a table card names the round's rank. You play 1–3 cards face down. LIAR flips only the previous player's cards, and whoever was wrong takes a hot-sauce shot from their own six (one is a ghost pepper, which knocks you out).
- `src/match.js`: `MatchHost`, which runs a dice or card table for local, remote and AI seats. In dice games each phone rolls and seals (commits) its own dice, and the host only sees them when someone calls.
- `src/multi.js`: the solo card table and Play with friends. A pf-link lobby (QR codes, emoji check, AI fill) and the per-phone view that draws the tavern from your own seat.
- `src/pf-link.js`: a copy of `sources/pf-link/pf-link.js`.
- `src/progress.js`: what the phone remembers between runs: records, trophies and the outfits they open, stakes, daily scores (`bluff-run-records`).
- `src/sfx.js`: synthesized sound effects, the tavern band and crowd, and each animal's mumble (no audio files).
- `test/engine.test.mjs`: rules tests. `test/sim.mjs`: balance simulation. `test/play.e2e.mjs` and `test/look.mjs`: browser play-through and screenshots. `test/learn.e2e.mjs`: the tutorial. `test/liar.e2e.mjs [dice|cards|multi]`: calls LIAR at real speed and checks the next round starts only after the reveal.

## Learning to play

- The first **New run** on a phone starts at a practice table against Moss: 3 dice each, no shop, no hearts at risk. The barkeep walks you through two scripted rounds (a true bid, then an obvious bluff), and the reveal explains the count. Skip it from any bubble. **Learn to play** on the title replays it.
- Every bidding turn shows how many of the face in focus you have (those dice glow, on the table and in the panel), what the bid still needs from the hidden dice, and "Expected on table: ~X" (your count plus a third of each hidden die, or a sixth without wild 1s). The picker starts on the smallest legal raise, with **+1 count** and **Same count, higher face** buttons.
- A strip above the panel shows this round's bids in order and the turn order, with an arrow on whoever is acting.
- The reveal shows each player's count and one sentence on why the loser lost.
- Things arrive one at a time: SPOT ON from table 2, and one-time tips the first time you see SPOT ON, Double Down, a charm, a trick or a boss curse (saved in `bluff-run-tips`).
- Your dice count sits in the HUD and ticks down when you lose one. Running out of dice says so: table lost, −1 heart, retry.

## Reading people

- **Tells.** Each run, every regular is given one of six mannerisms (`TICS`) as their tell. They do it far more often on a shaky bid (one that's a stretch from their own seat) than on a solid one, and other habits come and go at random. After each reveal the run notes which habits went with a stretch. Tap a name to see them. Two or more sightings with at least 75% bluffing marks it as the tell.
- **Reputation** (0 to 100, starts at 50) moves at every reveal. Being caught costs 12, a true bid that was called earns 9. It shifts how readily regulars call your bids and how much they believe them.
- **Stare**: two a table, once per bid. Bluffers crack 88% of the time (bosses 75%), honest bidders 14% (bosses 22%).
- **Swear**: once a round, from table 2. Two dice ride on the bid for whoever is wrong. Bluffers and bosses do it too.
- **Bluff pay**: each bluff that isn't the one called pays 1 chip, up to 2 a round.
- Bids also inform the AI: a believed claim counts as roughly half a sure die on that face.

## Modes

- **New run (liar's dice):** the solo roguelike, with 9 tables, the shop and bosses. Between bosses you pick one of two tables, each with its own prize (`PERKS`). Winning a run opens the next of five stakes.
- **Daily run:** the same seed for everyone each day. Only the first finished go is scored.
- **Card table:** liar's cards against three AI regulars, with tells, stares and a win streak.
- **With friends:** up to 4 phones at one table, dice or cards. Empty seats can be filled with AI regulars. If a phone leaves, an AI takes over its seat. Pairing needs the same Wi-Fi or one phone's hotspot, with no internet. Open with `?local` to pair two tabs on one computer for testing.

Between a LIAR call and everyone tapping Ready, the host ignores any further actions, so a double tap or a stale button can't call twice or bid into a reveal.

Fairness: dice are sealed with pf-link commit-reveal, so the host phone can't see your roll, and every phone checks every reveal. Cards are dealt by the host phone, so a determined host could peek at hands; a fully fair card deal would need a cryptographic shuffle. AI regulars' dice are rolled by the host.

## Characters and emotes

- Pick your regular from 11 animals and dress them up. The look is saved on the phone and shown on the title screen.
- Opponents have fixed looks per name, and each boss has its own.
- The 😏 button sends a quick emote. Regulars sometimes answer back, and the copycat copies you. They also emote by themselves after big bids, wins and losses. Emotes are plain data (`EMOTES` keys), ready for pf-link multiplayer.

## Rules as built

- You start with 5 dice, 4 chips and 3 hearts. 1s are wild except at the Dealer's table.
- Table 1 is a rookie table: its regulars call LIAR a little too readily and rarely bluff, and nobody can call SPOT ON there.
- Losing a table costs a heart and you replay it. Run out of hearts and the run ends.
- Act bosses, one of two picked per run: The Dealer (no wild 1s) or The Weathercock (every raise changes face); Madame Double (raises must add 2) or Ma Thunder (lost calls cost two dice); The Shade (your 6s are hidden) or Old Fogbound (two of your dice are hidden).
- The run is saved after every round, as soon as a call is made, so closing the game can't undo a loss. Luck comes from `mixSeed(seed, table, try)`, so a daily run is the same for everyone.
- AI players can see what types of dice you own, like jokers in Balatro, and judge bids with that in mind. Personalities change how readily they call Liar and how often they bluff.

## Balance

`node test/sim.mjs` plays a sensible bot in your seat (`N=300` for a quick look). With no upgrades it wins about 80% of table 1 and 20% of table 9. Whole runs are won about 3% of the time without shopping, 43% with simple shopping, and 63% when the bot also uses tells and stares, so reading people is worth about as much as a good shop.
