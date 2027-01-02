# PocketForge

A VibeLab collection of small installable PWA games and apps.

**Live:** https://simondoescode.github.io/pocketforge/


### Run it locally

To run it yourself later from the repo root:

```
python3 -m http.server 4173 --bind 127.0.0.1
```


## Structure

```
pocketforge/
├── index.html              # Launcher hub, lists every app from apps.json
├── apps.json               # Registry: one entry per app
├── manifest.webmanifest    # Lets the hub itself be installed
├── sw.js                   # Hub-only offline cache (ignores apps/)
├── assets/
│   ├── logo.svg            # PocketForge logo
│   └── icons/              # Hub icons (180, 192, 512)
├── _template/              # Copy this to start a new app
│   ├── index.html
│   ├── manifest.webmanifest
│   ├── sw.js               # Per-app offline cache
│   └── icons/
├── apps/
│   └── <slug>/             # Each app is self-contained
├── sources/
│   └── <slug>/             # Source projects for apps that have a build step
└── .nojekyll               # Serve files as-is on GitHub Pages
```

## Adding a new app

1. Copy `_template/` to `apps/<slug>/` (lowercase, hyphens, e.g. `apps/snake/`).
2. Replace `APP_NAME` and `APP_SLUG` in `index.html`, `manifest.webmanifest` and `sw.js`.
3. Swap in your own icons (180, 192 and 512 px PNGs).
4. Add an entry to `apps.json`:
   ```json
   { "slug": "snake", "name": "Snake", "type": "game", "description": "Classic snake.", "added": "2026-12-15" }
   ```
   `type` is `game` or `tool`. For a featured image, save a 640 x 400 picture of the game as `assets/featured/<slug>.webp` and add `"art": 1`. Raise that number when you replace the picture. Without it the card shows the icon.
5. Commit. The app goes live at `https://simondoescode.github.io/pocketforge/apps/<slug>/`.

## Apps with a build step

Some apps (like Swarmfall) are built from a source project kept in `sources/<slug>/`. The built files in `apps/<slug>/` are what gets served. For Swarmfall:

```
cd sources/swarmfall
npm install
npm run forge -- ../.. v2    # rebuilds apps/swarmfall/ with cache version v2
```

### Lemonade Inc.

Lemonade Inc. is plain JavaScript with no build step, so edit `apps/lemonade-inc/` directly (and bump `VERSION` in its `sw.js`). The street is three.js: `places.mjs` lays out the six places round the stand at 0, 0, `props.mjs` has trees, houses, shops and cars, `stand.mjs` the cart and its upgrades, and `people.mjs` everyone in town. They only produce triangles (`build.mjs`), so they run in Node too. `shaders.mjs` gives the pixel-art look: surfaces are painted in the shader, and a second pass draws dark lines wherever part numbers change. `stage.mjs` puts it on screen and never decides anything: sales, queues and money come from `engine.mjs`. Without WebGL the flat drawing in `scene.mjs` is shown instead. The icons and place pictures are drawn from the same models by `sources/lemonade-inc/bake.mjs`, and `sound.mjs` makes every sound in the browser. While the stand is open, `app.mjs` works the whole day out again after each price change or delivery (`simulateDay(state, events)`); what has already happened never changes. The page has three layouts (big screen, upright phone, sideways phone), and nothing on the main screen may need scrolling. Its tests live in `sources/lemonade-inc/`:

```
cd sources/lemonade-inc
npm test
node play.mjs      # plays the real page (needs Playwright and the local server)
```

### Reel Trouble

Reel Trouble is plain JavaScript with no build step, so edit `apps/reel-trouble/` directly (and bump the number in `CACHE` in its `sw.js`). Its design docs, README and (commented-out) tests live in `sources/reel-trouble/`.

### Glitter Jars

Glitter Jars is plain JavaScript and WebGL 2 with no build step, so edit `apps/glitter-jars/` directly and bump `VERSION` in its `sw.js`. `rules.js` holds the rules and `deal.js` deals, solves and measures boards; neither touches the screen. `stage.js` only draws what has already happened, so the board changes the moment a jar is tapped. The Daily must be the same on every phone, so `deal.js` may use whole numbers only, never `Math.random`, the clock or a time limit. Any change to dealing changes every board, so raise `VERSION` in `deal.js` with it and run `spare.mjs` again for the 50 boards in `boards.js`. A board under way is saved as its code and its pours. `scene.js` makes everything around the jars: a night painted once for each wave's theme, the shelves, and the twinkles, which only use transforms and opacity so a slow tablet keeps up. Jar styles in `looks.js` must never change what a jar holds. The pictures hidden in the vaults are in `pictures.js`: only add new ones at the end, because sealed vaults remember theirs by number. A jar can carry a mark in a board's code: `4=c` takes only colour c, `4!c` stays shut until colour c is finished, and `4~` lets one unit through at a time. `rules.js` and `deal.js` each apply these, and `boards.mjs` checks that they agree. A shared link holds the whole board after `#board=`, so old links keep working when dealing changes. Add `?fps` to the address to see how well a device keeps up.

```
cd sources/glitter-jars
node boards.mjs 1000        # every board can be won, and sits in its wave's difficulty range (10000 takes a few minutes)
node boards.mjs 30000 4 twists   # the same for about 10000 boards of each special jar, some 20 minutes
node play.mjs               # plays the real page through taps (needs Playwright); add a name, such as save, to run one part
node colours.mjs            # how far apart the colours look, with each kind of colour blindness
node listen.mjs             # every sound can be heard and none is too loud
node art.mjs                # the icon and the hub picture
```

### Edge Pong and pf-link

Edge Pong is plain JavaScript with no build step, so edit `apps/edge-pong/` directly (bump `VERSION` in its `sw.js` and `BUILD` in `app.js` together, so phones on different versions don't pair). It uses pf-link, the local multiplayer connection layer, whose canonical copy, docs and tests live in `sources/pf-link/`:

```
cd sources/pf-link
npm install
npm test
npm run test:pong
```

### Bluff Run

Bluff Run is built from `sources/bluff-run/` (Three.js + Vite). Rebuild with:

```
cd sources/bluff-run
npm install
npm test
node scripts/forge-pack.mjs ../.. v2    # rebuilds apps/bluff-run/ with cache version v2
```

### Mini Golf Mischief

Mini Golf Mischief (party mini golf) was called Rumpus Green until version 15. Its folder, saves and links keep the old name, so nobody loses their stars. It is plain JavaScript with no build step, so edit `apps/rumpus-green/` directly. Bump `VERSION` in its `sw.js` and `BUILD` in `net.js` together. Every phone works out the same game from the same actions, so `sim.js`, `course.js`, `holes.js`, `random.js` and `maths.js` must not use `Math.sin`, `Math.random`, `Math.hypot` or the clock. Holes in `holes.js` are laid like a road, piece after piece. Every hole can also be played after dark, flipped left to right; `number()` in `course.js` gives each one the fixed number its stars and golden duck are saved under, so never reorder `HOLES`, only add holes at the end (each one names its place). On a big screen (`tv` in `app.js`) the game runs as on one device, and phones only send what a finger does (`remote.js`). Surprise courses come from `random.js`: any words are a code, and `numberFor()` turns it into hole numbers from 1000 up. Changing how it lays holes changes every code already shared. `island.js` works out the floating island under each course from the shape of its floors, with the falls, clouds and sky, so a new hole gets its island by itself, and `giants.js` finds the best spot for the place's giant. `sets.js` has one set piece per hole, in the same order as `HOLES`, so a new hole needs one there too. London, Zurich and The Shopping Mall keep most of their own things in `towns.js` (vehicles, scenery, animals, giants) and their set pieces in `townsets.js`. Three road pieces came with them: `lift` is a bridge that opens, `bar` a gate that opens and shuts by the clock, and `cross` a road or tram line that traffic uses. A new place needs an entry in `COURSES`, `THEMES` (`props.js`), `LANDS` and `DUSK` (`island.js`), `MOODS` (`light.js`), `ORDER` and `MIX` (`music.js`), `FRONT` and the lane colours (`app.js`), a sky in `skies.mjs` and a picture from `places.mjs`. `perils.js` draws the cracking floors and the giant's light. What happens on them is in `sim.js`: which tiles break comes from the game's seed, and computer players can't see it. `light.js` is all the light: a mood per place, its materials, the fog and the film-like colours. Each place reflects a real sky or room from `skies.bin`, which `skies.mjs` packs from Poly Haven's free HDRIs. Lamps, neon and the soft dark along the kerbs are painted once per hole into a small map, so a new hole is lit by itself and there is no glow pass that could turn the screen black. Use `paint()`, `stuff()` and `lane()` from there for anything new, because weak tablets get a plainer twin of every material. `announce.js` holds the turn cards, result banners and first-time cards, so a new kind of obstacle needs a card there. The number of holes changes which one is the hole of the day: the step in `ofDay` must share no factor with the count, and `robots.sh` must use the same twists. After changing holes or physics:

```
cd sources/rumpus-green
./robots.sh 3        # a robot must finish every hole at par or better, and replays must match
node net-test.mjs    # four phones on slow links must agree on every hole
node steal-test.mjs  # the points when one ball knocks another in
node rules-test.mjs  # who goes first, running out of putts, points for boxes, turbo and the bomb
node settle.mjs 0-17 # every putt must come to rest; also 18-35, 36-59, 60-125, 126-153 and 1000-1040
node wild.mjs 0 10   # a robot plays ten surprise courses
node ducks.mjs       # new hiding places for the golden ducks, to paste into holes.js
./robots.sh daily    # every hole of the day, with its twist
node plan.mjs > holes.svg   # every hole drawn from above
```

`wifi.e2e.mjs` pairs three real pages and plays a hole, and `bigscreen.e2e.mjs` does the same with one big screen and two controllers. `menu.e2e.mjs` checks the opening screen: swiping, adding players, the rules and a quick start. Its pictures of the places come from `places.mjs`, to run again after changing how a place looks. `rejoin.e2e.mjs` checks leaving and coming back. `aim.e2e.mjs` checks that the view returns to the ball, that a putt can be cancelled and that a course link opens. Add `?local` to the URL to pair tabs on one computer.

### Wobble Tower

Wobble Tower is plain JavaScript with no build step, so edit `apps/wobble-tower/` directly. Bump `VERSION` in its `sw.js` and `BUILD` in `net.js` together, or phones on different versions could pair. Only the phone that starts a game runs the physics (`sim.js`, Planck.js) and the rules (`rules.js`); neither touches the screen, so scripts can play them by the hundred. The others show what it sends (`far.js`), and `party.js` handles joining, dropping out and pausing. `fun.js` (reactions and throws) must never be given the match. Finger paintings (`paint.js`) go to each phone once, and a player’s look carries only a short code for theirs. Models in `furniture.js` must stay inside the physics shapes in `items.js`. Add `?tune` to the address for sliders, and `?local` to play between tabs on one computer. After changing physics, items or rules:

```
cd sources/wobble-tower
npm install                 # once
node settle.mjs             # towers stay put, nothing jitters
node rules.mjs 8            # whole matches, with the rules checked at every step
node bot.mjs 12             # how tall towers get, left alone and wrecked
```

While somebody builds, the tower sets from the bottom up (`firm` in `sim.js`), so a wobble costs the top and not the lot. Sabotage shakes it loose again. A drop within `neat` metres of the middle of what’s under it is a Perfect, which sets everything beneath it at once. The line-up at the end (`finale.js`) is drawn from each player’s `stack`, saved when their go ends.

`node sources/wobble-tower/phones.mjs two` plays between two pretend phones. The other runs are `four`, `slow` (bad WiFi), `drop2`, `drop4` (phones leaving and coming back), `tricks`, `fun`, `paint` and `rtc` (real WebRTC). `vendor.mjs` rebuilds the bundles in `vendor/`.

### Peck and Cover

Peck and Cover is plain JavaScript with no build step, so edit `apps/peck-and-cover/` directly. Bump `VERSION` in its `sw.js` and `BUILD` in `net.js` together, or phones on different versions could pair. `land.js` says where everything stands and `rules.js` runs the round, and neither touches the screen. The rules move birds in ticks of a twelfth of a second, and `at()` glides between ticks for both the picture and the shots. Hens and the dog are single models hung on the joints in `rig.js`, which the bake script shares, so run `npm run models` if a joint's resting place changes. The clay models are sculpted by scripts in `sources/peck-and-cover/` and packed into `models.bin.gz`:

```
cd sources/peck-and-cover
npm install                 # once
npm run models              # after changing birds.mjs or props.mjs
npm run vendor              # after changing three-entry.js
npm run robot               # pretend players of different skill, to set the star scores
node play.mjs /tmp 844 390  # plays the real page with taps and takes pictures (needs Playwright)
node duel.mjs               # a whole duel between two pretend phones
node look.mjs out.jpg "const r=new R(5);run(r,14);s.tick(r);s.frame(0)"   # a picture of any moment
node listen.mjs /tmp/sounds  # renders every sound, checks its level, and makes a reel of a round
```

If a prop moves in `land.js`, its solid box in `SOLID` has to move too, or corks will pass through it.

### Squint

Squint (a puzzle game played with your head) is plain JavaScript with no build step, so edit `apps/squint/` directly and bump `VERSION` in its `sw.js`. `tracker.js` finds both eyes in the camera picture in a worker, using MediaPipe's face detector. `eye.js` turns that into a viewpoint, measured against the pose the player starts in, so screen size, camera position and face size don't matter. `glow.js` draws the lines and flat shapes through an off-centre camera placed at that viewpoint, with the screen as the plane z = 0. `levels.js` holds the levels: each one says how close the player is (`heat`) and whether they are on the spot (`hot`). A level with its own rules can say `won` instead, and `robot` tells the tests how to beat it. Keep every spot within 10 degrees of straight on, or the camera loses the face. `ending.js` draws the certificate. Passing the phone gives two to four players the same three levels (`ROUNDS` in `app.js`), one drawn from each kind, with 60 seconds a turn. The tests use `head.mjs`, a head modelled in 3D that nods and turns from the neck, so no real face is involved. Face photos are off unless the player ticks the box, live only in memory, and go when the player leaves the ending. Add `?debug` to the address for `window.__squint`, and `&level=5` to unlock levels. To check it:

```
cd sources/squint
npm install                 # once, only to update the tracker
npm run vendor              # copies the tracker into apps/squint/vendor
node face.mjs               # plays all 12 with a pretend 3D head; add slow, tablet, offline, party or 5-8
node finger.mjs             # plays all 12 with a finger, and tries a refused camera
```

## Rules of thumb

- **Each app is self-contained.** No shared JS or CSS between apps, so each one installs and runs offline by itself.
- **Use relative paths only** (`./`, `icons/...`), never `/`, because the site lives under `/pocketforge/`.
- **Bump `VERSION` in `sw.js`** whenever you change an app, or installed copies will keep the old cached files.
- **Updates:** the hub's refresh button (it also checks by itself when you open the hub) asks every installed app to update, shows what's new or updated, and badges those cards. Inside an app, the snippet from `_template/index.html` shows a "New version ready · Reload" button when an update lands. Keep that snippet in new apps.
- **Back button:** the back snippet in `_template/index.html` makes the phone's back button or swipe step back inside an app, and only leave from its first screen. Keep it in new apps, and if the app has more than one screen, set `window.pfBack = { deep: () => screen !== 'home', go: () => { /* one step back */ } }`. During play, back pauses and pressing it again carries on. Open `<dialog>`s close by themselves. Never call `history.pushState` in an app, and pass `history.state` on in any `replaceState`, or the snippet loses its place. The hub uses the same snippet.
- **Screen height:** size a full screen with `height: 100%` on `html` and `body`, not `100dvh` or `100vh`. In some installed apps on Android those also count an address bar that isn't there, which pushes the bottom of the page off the screen. Where a share of the height is needed, use `calc(var(--dvh, 1dvh) * 40)` with the small height script at the end of `<head>` in, for example, `apps/muehle/index.html`.
- **Search:** the hub's search box looks through each app's `name`, `slug` and `description` in `apps.json`, with names first, so put the words people would type in the description.
- **Favourites and stats:** the hub keeps favourites in `localStorage` under `pf-favs`. The play time snippet in `_template/index.html` adds up each app's time under `pf-play:<slug>`, and the hub's stats page reads it, so keep that snippet in new apps too. Size and offline come from the app's service worker and any cache whose name starts with `<slug>-`, so keep that prefix. Nothing leaves the device.
- Each app's manifest and service worker are scoped to its own folder, so every app installs as its own home-screen icon.

### Broadside

Broadside (Battleships with anime mech warships and battle cutscenes) is plain JavaScript with no build step, so edit `apps/broadside/` directly. All art is drawn in code at 240 pixels wide (`gfx.js`, `ships.js`, `portraits.js`) and scaled up by a whole number, so there are no image files apart from the icons. When you change a file, bump `VERSION` in its `sw.js` and `BUILD` in `game.js` and `net.js` to match, so two phones on different versions don't pair. Add `?local` to the URL to try two-phone play in two tabs on one computer, plus `&slot=a` and `&slot=b` so each tab keeps its own save (needed to test Rejoin Battle). Each ship type has its own special shot (`SPECIALS` in `rules.js`), which recharges over its owner's turns and is lost when the ship sinks.

### Dibs

Dibs (a domain name finder) has its screens in React with Material UI. Edit those in `sources/dibs/src/` and run `npm install && npm run build` there, which writes `apps/dibs/app.js` with everything packed in. Never edit `app.js` itself. The lookups and words (`check.js`, `words.js`, `data.js`) are plain JavaScript, edited in `apps/dibs/` directly. Bump `VERSION` in its `sw.js` either way. In `src/`, `core.js` is what the app does and saves, `theme.js` has the look, and `routes.js` lists the links that open straight to a screen (such as `#/?words=tinker&ends=link`, `#/name/faff.page` and `#/shortlist`). `npm run e2e` plays the whole app with pretend registries. `data.js` holds the endings, the word packs, each registry's lookup address and Porkbun's standard prices, used for comparison and when there is no real one. They are a dated copy: get new ones from `https://api.porkbun.com/api/json/v3/pricing/get?tlds=link,fun` and change `PRICES_ON` too. `check.js` asks Google's DNS service first: an answer there means the name is taken, so none of Vercel's limit is spent on it. The rest go to Vercel's public price search in batches, which gives the real price of each exact name and says if it is premium. Prices are remembered for an hour. The list goes as a form, not JSON, because Vercel doesn't answer the permission check browsers make before sending JSON. If Vercel would sell a name, it's free. If Vercel sells that ending but not that name, the registry (RDAP) decides between "taken" and "not for sale". Without an answer from Vercel (it doesn't sell .uk), only a 404 from the registry counts as free, and the price is shown as "usually". If the registry doesn't answer, the name is "maybe". Some registries block lookups from data centres, so test on a real phone as well. `words.js` makes the four-letter names, reads the thesaurus, and turns patterns (`apple*`, `*apple`, `*apple*`, `apple+pay`) into names. A four-letter or pattern search trusts Vercel when it says a name can't be bought, so it doesn't flood the registries. Vercel states a limit of 3,750 every five minutes, though it has refused after far fewer names; then it answers 429, and Dibs says when to carry on. The word lists are made from SCOWL, WordNet and Moby:

```
cd sources/dibs
npm install          # once
npm run words        # rebuilds four.js and similar.bin.gz in apps/dibs/
```

### Vendetta

Vendetta (a vending machine that gets stuck on purpose) is plain JavaScript with no build step, so edit `apps/vendetta/` directly and bump `VERSION` in its `sw.js`. The stock is in `items.js`. A gift link stores everything after the `#`, including the item's code and the number of the line picked, so add new lines to the end of a list or old links will show a different one.

### Mühle

Mühle (Nine Men's Morris) is plain JavaScript with no build step, so edit `apps/muehle/` directly and bump `VERSION` in its `sw.js`. `rules.js` has the board and rules, `ai.js` the computer player and hints (its levels are in `LEVELS`), `net.js` two-phone play through pf-link (`BUILD` there must match `VERSION` in `sw.js`, so phones on different versions don't pair), `board.js` the stones, markers, camera and touch, `world.js` the scenery, light and windmill, `sound.js` the effects, `music.js` the tune and who plays it, and `app.js` the screens and turns. `vendor/three.js` is a cut-down Three.js 0.187 holding only the classes these files use, so a new class has to be added there too. Make it again with esbuild from a file with `export { ...names } from 'three';` and `mergeGeometries` from `three/addons/utils/BufferGeometryUtils.js`, using `--bundle --minify --format=esm --legal-comments=inline`. Add `?debug` to the URL to get `window.__m`, or `?local` with `&slot=a` and `&slot=b` to try two-phone play in two tabs.

### Vroom Room

Vroom Room (car stunts in 3D) is plain JavaScript with no build step, so edit `apps/vroom-room/` directly and bump `VERSION` in its `sw.js`. `levels.js` has the track pieces and all the tracks, `physics.js` the two ways to drive (`Rail` when "Easy driving" is on, where every jump lands, and `Car` for the full controls), `stage.js` the road and what stands on it, `places.js` the six places (sky, light, land and what stands on it), `beach.js` what stands on the beach, `rides.js` the lifts, see-saws, big wheels, bowls, moving belts, ships and the storms and floods that chase the car, `stunts.js` the wind fans, big pipes, barrel-roll ribbons, windmills and sandcastles, `nature.js` the trees, rocks and ground they are made from, `setpieces.js` the cliffs, trains, containers and rooftops the road runs over, painted edges, falling bridges, fire rings, light tunnels, cogs, arches and signs, `event.js` the grandstands, crowd, flags and lights, `cars.js` the 17 cars and how each one drives, `garage.js` the night garage they stand in, `extras.js` the driver levels, garage parts and rivals, `runs.js` the rivals' recorded drives, `fx.js` the fire, smoke, water and fireworks, `post.js` the glow and film colour, `robot.js` the robot driver, `scout.js` the worker that drives surprise tracks ahead of time, `sound.js` the effects and music, and `app.js` the screens, touch and camera. After changing a track or the physics, let the robot drive everything:

```
cd sources/vroom-room
node drive.mjs          # can every track be finished, also from each flag?
node drive.mjs cars     # can every car finish every Big track?
node drive.mjs times    # a spread of times, for the three-star time `t` in levels.js
node keys.mjs           # can each secret key be reached?
```

`vendor/three.js` is a cut-down Three.js 0.187, made the same way as Mühle's from the names in `sources/vroom-room/three-entry.js`. Add `?debug` to the URL to get `window.__v`. How much detail is drawn is one of the five `LEVELS` in `app.js`; on "Graphics: auto" it steps down when a phone can't keep up. The lowest is a plain look for weak tablets, and `isWeak` picks it straight away from the name of the graphics chip: no shadows, simple light (`plain()` in `cull.js`), nearer haze, and scenery built with fewer corners (`coarse` in `shapes.js`). At every level `cull.js` leaves out what the camera can't see. Give an instanced mesh `moves = true` if its places change after the track is built. Today's track comes from the date, so everyone gets the same one, and the robot drives surprise tracks first to set their star times. That happens in a worker, so the game never waits for it. `CUPS` in `levels.js` builds one cup per place from the `b` tracks set there, and silver or better wins one of the `METALS` paints in `cars.js`; three more are won with 15, 30 and 45 secret keys (`KEYPAINTS`). `KEYS` in `levels.js` says where each track's key hides: `node hide.mjs` looks for a spot off the obvious line, and `node keys.mjs` checks it can be fetched and driven home. `node pictures.mjs` takes the pictures of the tracks for the track list, at the moments listed in it. When rebuilt tracks make old times meaningless, raise the number in `save.built` in `app.js`. The hazards (`press`, `swing`, and the short landings made by `trap`) run off one clock shared by the physics and the picture; with easy driving they only push the car back and cost three stars, with full controls they can wreck it. The robot brakes and waits for them, and `drive.mjs` checks that a careful easy driver never gets hit.

There is one list of tracks, `TRACKS`, place by place with the gentle ones first, and every track can be driven both ways (`save.easy`). Everything saved goes by the track's `id`, so new tracks can go anywhere in `MORE`, but never change an `id` or the order inside `LITTLE`, `BIG` or `MORE`, because the ids are counted from them. A new car needs a line in `CARS`, a shape in `SHAPES`, a horn in `sound.js`, a picture in `pics/cars/` and a line in `sw.js`.

No sound is a recording. `bake.js` builds each one from pulses, noise and ringing tones, once, in a background worker: engines (`MOTORS`, nine loops each), single sounds (`SHOTS`, each with its loudness in the mix), loops, places and echoes. `sound.js` plays them: groups with a slider each, a limiter, `drive` for the gearbox and tyres, `other` for a rival, `source` for anything that makes a noise from a spot, and a band per place that grows with `energy`. `hear` in `app.js` tells it what is going on, once per picture, and `surfaces` in `levels.js` says what the road is made of. `node sounds.mjs` lists how loud everything is. Aim for a normal run near -16 LUFS.

In the air nothing levels the car with full controls: it keeps the spin it left the ramp with until the player leans, and stops turning when they let go (`steered` in `physics.js`). Easy driving still lands every jump by itself.

Checkpoints are gates (`gates` in `stage.js`): a post with a lit pink number and an arm the car knocks open, which is only for show and never slows it. They turn green once passed. The trackside adverts for the other apps are in `ads.js`, six to a track. To add one, put its icon in `pics/ads.webp` (176 pixels square, seven to a row) and a line in `ADS` in the same order.

The speed button (`PACES` in `app.js`) runs the whole drive faster, clock included, so jumps, star times, rivals and saved runs fit at any speed.

Stunts fill the nitro tank (`fill` in `app.js`); with easy driving it only fires where `safe` says nothing is in the way. Every rival drives a run the robot made, so after changing a track or the physics write them down again with `node rivals.mjs > ../../apps/vroom-room/runs.js`. Everything earns rep, and `PARTS` in `extras.js` says which level unlocks which part. Any place can be driven after dark: always ask `look(id)` in `places.js` for a place's colours, not `PLACES[id]`. `node drive.mjs` takes a share such as `1/4`, so that four can run side by side.

### Full Metal Gumball

Full Metal Gumball (endless one-finger driving to heavy metal or techno) is plain JavaScript with no build step, so edit `apps/gumball/` directly. Bump `VERSION` in its `sw.js` and `BUILD` in `net.js` together, or phones on different versions could pair. `pace.js` decides how good the picture is: it steps down when the game is slow, sharpness last, and climbs back between drives. `meter.js` is the speed readout in Settings. Settings open over the front screen or over a paused drive, and `closeSettings` in `app.js` goes back to whichever it was. `plater.js` is the keyboard for writing a number plate. `kits.js` holds the body kit parts, worked out from each car's own lines; their names, prices and kits are in `shop.js`, and the garage's groups and camera views are `TABS` and `VIEWS` in `app.js`. `cabin.js` draws what you see through a car's windows (seats, dashboard, driver) in the glass itself, with no extra shapes. After changing a car, run `node traffic.mjs` too, because traffic and police are made from the same cars. `cuts.js` has the changes from one screen to the next (the slanted panels, the short film before a drive, the place plate and the walk round the car at the end); wrap a new screen change in `Cuts.wipe`. `road.js` lays the endless road from a seed, with a new place every 1.4 km. `sim.js` has all the rules (gears, traffic, police, crashes, coins, nitro, power-ups) and draws nothing. `tricks.js` has the rules for what only one place does (such as ice or lava bursts) and for the truck, gumballs or helicopter that end each place, and `stage.js` draws them; the bosses are off in a race, and everything else there may only go by the shared clock. `jobs.js` has the three jobs of a drive, `ghost.js` records and replays your best drive (kept apart from the main save), and `weather.js` draws rain, snow, sand and embers on every second lap, and `places.js` has the look of each place at golden hour (`LOOKS`) and on a wet neon night (`NIGHT`), which take turns along the road and swap every lap. `world.js` draws it all, with the props in `models.js`, the detail on the trucks seen from close by in `trucks.js` and on the ramps, loops and tricks in `stunts.js`. `light.js` has the lighting: the two sky photographs in `skies.bin` that light every material, the mist (which it adds to every material by itself, so it must stay the first import in `app.js`), the wet road, and the wear on painted things. `LEVELS` in `app.js` has five looks, from plain with no photograph lighting (weak tablets) to all of it, and the loop below it draws fewer dots and then drops a level when a phone falls below 60 pictures a second. `title.js` is the chase behind the title screen: it moves the cars and camera itself and never runs the rules, and its police lights flash slowly on purpose (under three times a second). `tutor.js` is the lesson for first-time drivers. `pilot.js` is for laptops: it tells touch from mouse and keys (`desk.on`, and `.desk` on the page), and lets arrow keys and Enter work every menu. The driving keys are in `app.js`: up or W to go, left and right or A and D to steer, Space for nitro, Esc or P to pause, F for full screen. With a mouse, hold and slide, and the right button is nitro. A lesson step with other words for keys has them as `keys` in `tutor.js`. `shop.js` holds the prices and prizes, and `garage.js` and `machine.js` draw the garage and the gumball machine. In `app.js`, `bench` draws the bars that compare a car or an upgrade with what you have now, and `celebrate` is the moment after you buy something. A turn of the machine is a chain of steps (`phase` in `machine.js`): each says what just happened, and `heard` in `app.js` answers with sound and vibration. Every step moves on by itself if nobody taps. Every car is built by `carbody.js` from real measurements in metres: a few outlines for the skin, then windows, lamps and grilles drawn flat and laid on it. `homecars.js` has the game's own 17 cars and `lookalikes.js` eighteen in the style of real ones, with our own names and no badges. `tub` in a shape cuts an open pickup bed into the body. After changing one, look it over with `node cars.mjs --sheet out.png <id>` and make its garage picture with `node cars.mjs <id>`. `metal.js` is the band: six songs written as notes and played on made-up guitars, bass and drums. `club.js` has four house, garage and techno tracks in the same parts, chosen in settings. `bake.js` builds every sound in a background worker and `sound.js` plays them, adding more of the music as the car shifts up. `speed.js` has the blur and the streaks of air at speed; phones without the finishing pass in `post.js` get the cheaper blur, and the weakest get the streaks alone. `app.js` has the screens, touch and camera, and `STATIONS` there names a radio station for every song.

Every drive has its own `Trip` (`road.js`): the order of the places, big pieces of road and big chases, shuffled from the seed, and whether it sets off at night. Ask `placeAt(s)` or `placeNo(n)`, never count through `PLACES`. Races, the lesson and the title screen have no trip and keep the plain order. Before most borders the road forks (`fork` in `tricks.js`, the sign in `forks.js`): the side you are on picks the next place. Today's road is a `Sim` with `day` set: it has no forks, and nothing that is laid on it may depend on how you drive, so anything in `put` must use the dice it is given (`L`), not what happens on the road (`R`). A link with `?beat=<metres>&day=<number>` brings a friend to the same road. After gear 6 come four gold gears (`GEARS`, `NEED`).

Keep words off the road: in `app.js`, wrap anything that only explains in `hint(key, say, times)`, so that it stops once the player has seen it. Camera shake goes through `shake(k)` and obeys `CALM`; anything that flashes stays under three times a second and obeys `save.gentle`. `tier()` decides how much of the band plays; aim for about -16 LUFS with quiet stretches.

Two phones can race. `race.js` is the rules of `sim.js` with a rival: both phones lay the same road and traffic from one seed and a shared clock, so only the cars and what they hit are sent. Each phone decides what happens to its own car. `duel.js` has the race screens, messages and result. `net.js` pairs the phones through [pf-link](sources/pf-link/README.md). Add `?local` to race between two tabs of one browser.

The multiplier lives in `sim.js`: `GIVES` says what each trick is worth, `BREAKS` what loses it. `say` feeds it, so a new trick only needs an event and a line in `GIVES`. It is off in the lesson and in a race.

`shapes.js`, `nature.js`, `cars.js`, `ads.js` and much of `bake.js` and `fx.js` are copies from Vroom Room. Apps share nothing at run time, so a fix in one needs copying to the other. The traffic is Vroom Room's cars, thinned out to three sizes and stored in `traffic.bin`. `traffic.js` dresses them: signs, number plates, roof loads, indicators, and the three police cars. It measures each body first, so a new car needs no positions.

```
cd sources/gumball
node drive.mjs          # a robot drives both modes: how far, how many crashes
node chase.mjs          # how long the police chase, and that they never pass through anything
node roads.mjs          # every drive is different, forks go where they say, today's road is the same for all
node race.mjs           # two robots race: same road on both sides, overtakes, knocks
node sounds.mjs         # how loud each sound and song part is
node traffic.mjs        # make traffic.bin again
node skies.mjs          # make skies.bin again
node cars.mjs           # garage pictures of the cars named (needs Playwright)
```

`three-entry.js` is what goes into `vendor/three.js`. The skies are Venice Sunset and Dikhololo Night from [Poly Haven](https://polyhaven.com) (CC0).

Add `?debug` to the URL to get `window.__g`, and `?seed=5` for the same road every time.

### Pizza Snail

Pizza Snail (a pizza-making game for ages 2 to 6) is plain JavaScript with no build step, so edit `apps/pizza-snail/` directly and bump `VERSION` in its `sw.js`. All art is drawn in code in `art.js` (ingredients, dough shapes, places) and `cast.js` (the visitors and the snail), all sound is synthesised in `sound.js`, the soundtrack is written and played in `music.js` (`BAND` says who plays in each step, `LEADS` which instrument each visitor brings), and `game.js` has one entry per step in `stages`. The short side of the screen is 400 units on phones and up to 600 on tablets, and `U` says how much roomier than a phone it is. What each topping, and each pair in `COMBOS`, does to a visitor is in `surpriseBits` (particles), `surpriseLook` (changes to the visitor), `surpriseBehind` and `surpriseFront`, with its sound in `play.fx`; the surprise book replays the same code. In `cast.js` each visitor's textured body is painted once and kept (`pic`), with leaves, tails, arms and faces drawn live on top; `settle` eases every change of face or pose into the next, `hands` decides where the arms go, and `sway` swings loose parts. Characters move through `actor` (springs for squash, lean and jumps) and `ARRIVE` (how each visitor turns up), and keep time with the music through `beatNow`. Every shape goes through `paper` in `art.js`, which lights it from the top left and shades it with `shade`, so one change there restyles the whole game; still parts are drawn once and kept (`keep`, `keyParts`, `view`). The home meadow follows the time of day (`HOME`), and `sharp` lowers the resolution a little on devices that can't keep up. A visitor's first present is something the snail wears, the second is a shell paint (`PAINTS` in `art.js`), and after that balloons; `order` picks what they ask for each time, and the third tab of the book (`closet`) dresses the snail. Steps join up through `route` and `go`: kitchen steps slide along one table, the camera tilts between the table and the view beyond it, and a step with `pizzaAt` hands its pizza to the next one. During the kitchen steps the visitor watches from `peeker` and responds through `react`. Finished pizzas are photographed by `takePhoto` and the newest twelve are kept on the device, in the second tab of the book. Chopping splits food along the line the finger draws (`split` and `piecePicture`), and the pizza is cut at the angles drawn, always through the middle. Each visitor says thank you in their own way after the last bite (`encore`, `encoreLook`, `encoreBehind`). From 1 December to 6 January (`festive`) it snows on the home meadow and the shell wears coloured lights. Pictures that are slow to paint are made ahead of time (`getReady`, `chore`) so steps don't stutter. Once all six presents are in, and again after all six paints, there is a fireworks party on the home meadow (`party`), and tapping the scenery makes things pop up (`poke`). A pizza left half made is kept in `pot`, with its own storage key, and its visitor waits with it on the home meadow (`keepPot`, `fromPot`); anything new that belongs to a pizza has to be saved there too. Tapping a visitor's wish opens a menu (`stages.visit.menu`) so one person can order and another cook, the chick in the topping step takes back the last piece (`undo`), and finding every surprise turns the shell gold (`golden`). The grown-ups' panel is a plain `<dialog>` in `index.html`, opened by holding the cog under the speaker button, and Android's back gesture acts as the home button (`guard`). Add `?debug` to the URL to get `window.__p`, which can pause and step the clock.

### Pith

Pith (slicing lifelike fruit) is plain JavaScript with no build step, so edit `apps/pith/` directly and bump `VERSION` in its `sw.js`. `shapes.js` has what each fruit is (one radius for every direction, written so it works as both JavaScript and GLSL), `fruit.js` how it looks outside and inside (`RECIPE` answers "what is at this point?" for any point in the fruit, so a cut at any angle is right), `rules.js` cutting, scoring, combos and lives with no drawing, `levels.js` the places, levels and waves, `stage.js` the backdrops, juice, blade and finishing pass, `sound.js` every sound and the music, and `app.js` the screens and touch. A cut rebuilds no mesh: the shader hides one side and draws the face. In `stage.js`, `PAINT` draws the five places (then blurred like a lens), the counter in front of them is in the `behind` shader, `BITS` lists the seeds and flesh that fly out of each fruit, and `cut` gathers everything that happens at the moment of a cut; the freeze, close-up and vibration are in `happen` in `app.js`. One swing can quarter a fruit: `turned` in `rules.js` decides when a finger that has crossed it and turned may cut the two halves again. A frozen fruit (`ice`) and a coconut (`tough`) need two swipes, and a mango (`cheek`) counts a slice beside its flat stone as clean. After changing levels, scoring or the rules, let the robot play: Duels run over `sources/pf-link` (`net.js` pairs, `duelPlan` in `levels.js` builds the same waves on both phones, and the duel part of `app.js` swaps scores and stones); keep `BUILD` in `net.js` in step with `VERSION`. `awards.js` lists the awards.

```
cd sources/pith
node robot.mjs          # every level at three skills
node robot.mjs stars    # the same, and rewrites the star scores in apps/pith/stars.js
node robot.mjs modes    # Endless and Sixty
node robot.mjs daily    # a week of Today boards
```

The Today board is made from the date (`dailyPlan` in `levels.js`), so changing it changes the board for everyone. Losing a level twice in a row gives an extra edge (`plan.extra`). Wheel and lengthwise levels throw fruit side-on and draw marks where to cut (`guide` in `rules.js`, `Marks` in `stage.js`). How finely it draws is one of five steps (`DETAIL` in `stage.js`), timed on the first load and lowered by `judge` in `app.js` if play is slow. `?debug=still` loads the game without its loop, for tests. Blades change colour and sound but not the score: looks are in `blades.js`, sounds in `BLADE` and `LOUD` in `sound.js`. `vendor/three.js` is a cut-down Three.js 0.187, made from `sources/pith/three-entry.js`. Add `?debug` to the URL to get `window.__p`, or `?debug=still` to stop the clock and step it with `__p.frame(1/60)`.

### Tagalong

Tagalong (reads, inspects, copies and writes NFC tags) is plain JavaScript with no build step, so edit `apps/tagalong/` directly and bump `VERSION` in its `sw.js`. `ndef.js` has what a tag can hold: the bytes, what each record means, and `KINDS`, the forms for making new ones. `radio.js` talks to the phone (`Radio`) and has the steps for writing one tag (`Job`), `art.js` draws a tag from its contents, so a tag and its copy have the same pattern, and `app.js` has the screens. `backFrom()` there says where back goes from each screen: the arrow in the header and, through `CloseWatcher`, the phone's back button both use it, so a new inner screen needs a line in it. It uses Web NFC, which only Chrome on Android has, and which only gives access to NDEF data: no serial number cloning, bank cards or door fobs. Every tag is read before it is written, so the original, and tags with something on them, aren't written over by accident, and it is read again afterwards to check. Locking (`LockJob`) can't be undone, so it asks twice, and only ever locks the tag that was read, if it still holds the same thing. `batch.js` fills in `{number}`, `{serial}` and list columns when writing lots of tags (`Batch` in `radio.js` carries on from tag to tag), and works out what a QR code or a line of a list means, what a record looks like as a QR code, and the other ways a serial number is written. `qrcode.mjs` is the same QR maker the two-phone games use. The history, including what was on a tag before it was replaced, is kept in `tagalong-history` on the device, trimmed to about 400 KB because all the apps share the space. `secret.js` has the user's own keys: it encrypts records (AES-GCM, in an `application/x-tagalong` record holding a version, the first 4 bytes of the key's SHA-256, a 12-byte nonce and the encrypted message), and decrypts and checks links from NTAG 424 DNA chips. Web NFC has no raw commands, so keys can never be sent to a chip; don't add lists of default or leaked card keys. `READY` in `ndef.js` has the ready-made links (WhatsApp, Google review, profiles, directions), which are forms that make an ordinary link. The names people give tags are kept in `tagalong-names`, by serial number. The manifest makes the app a share target, which arrives as `?title=&text=&url=`, and adds the icon shortcuts, `?go=read`, `write` or `library`. Add `?sim` to the URL to try it on a computer with the pretend tags in `sim.js`.

### Pocket Notes

Pocket Notes (notes kept on the phone, editable from a laptop's browser) has its screens in React with Material UI. Edit those in `sources/pocket-notes/src/` and run `npm install && npm run build` there, which writes `apps/pocket-notes/app.js` with everything packed in, so nothing is fetched at runtime. Never edit `app.js` itself. The app's other files are plain JavaScript, so edit them in `apps/pocket-notes/` directly. Bump `VERSION` in its `sw.js` either way. In `src/`, `core.js` is what the app does, `ui.js` holds what is on the screen, `theme.js` has the look, and `routes.js` has the links that open straight to a note, tag, search or screen (such as `#/note/ID`, `#/tag/home` and `#/settings`). `store.js` has the notes: `LocalStore` keeps them in IndexedDB, `RemoteStore` shows a connected phone's notes, holds them in memory only and queues changes until the phone confirms them. If both sides changed the same words, the phone keeps its version as a second note. `link.js` is the connection: the laptop shows a random secret as a QR code, the phone scans it, PeerJS's public server introduces them (it only sees a hash of the secret), and everything after that goes directly over WebRTC, encrypted with a key made from the secret. It doesn't use pf-link, because that needs both devices to scan each other. It has no relay (TURN) server, so some networks will block it. Notes are saved as Markdown and shown formatted: `md.js` turns one into the other (anything the editor can't show, such as tables and images, stays as plain text), and `editor.js` has the editor, its typing shortcuts and what each toolbar button does. The editor is ProseMirror, bundled into `vendor/editor.mjs` from `sources/pocket-notes/` (`npm install`, `npm run vendor`). Tags are just `#words` in the text (`TAG` in `md.js`), and to-dos are Markdown checkboxes, so neither needs anything extra saved. Reminders are in `remind.js`, a plain script that the page and `sw.js` both load. There is deliberately no server, so they ring while the app is open, and catch up when it opens again; for a sure ring with the app closed, setting one also makes a calendar file for the phone's own calendar. After changing `md.js`, run `npm test` there: it checks that thousands of random notes survive being saved and opened. Computers start on the QR code and phones on the notes. `vendor/peerjs.mjs` is PeerJS 1.5.5 bundled with esbuild. To test on one computer, run `npx peerjs --port 9000` and add `?broker=9000` to the address.

### Eggicorn

Eggicorn is plain JavaScript with no build step, so edit `apps/eggicorn/` directly and bump `VERSION` in its `sw.js`. `app.js` runs the game and saves it, `brain.js` decides what a unicorn does next (each habit is a short generator script), `unicorn.js` is the body, poses and hair, `friends.js` lists the twelve friends and the names, and `things.js` holds everything you can buy or find. `paint.js` is the egg painting and how its colours become a unicorn (saved as `look` on that friend), `bed.js` is bedtime and the grown-ups' timer, `care.js` is the bath, plasters and picnic, `games.js` is the six bigger games (hide and seek, star trail, block tower, balloons, slide, party), `ballgame.js` is the ball with its hoop, `duets.js` is what two friends do together, `album.js` is the camera and `voice.js` the recorded giggle and name. Photos and recordings stay in the browser's own storage (`keep.js`), are never sent anywhere and must never be added to this repo. Colours and light live in `light.js`. These files are made by scripts: the body (`body.bin`, `body-small.bin`), the pictures on the buttons (`pics.json`) and the cut-down Three.js (`vendor/three.js`):

```
cd sources/eggicorn
npm install && node vendor.mjs           # only to change what is taken from Three.js
node bake.mjs && node bake.mjs small     # the unicorn's body, fine and simple, after changing its shape
node pics.mjs                            # the button pictures, after changing a thing (needs Playwright)
node robot.mjs first                     # also: pokes 1, friends, paint, bed, two, care 1, album, voice, games 1, together 2, ball 2, outings, sounds, speed, offline
```

`pics.mjs` and `robot.mjs` need the repo served at port 4173 (the top of each file says how). Add `?debug` to the address to reach the game as `__e`, `&h=20` to see it at 8 in the evening, and `&plain` to see what slower tablets get (`weakChip` in `stage.js` decides).

### Frog School

Frog School is plain JavaScript with no build step, so edit `apps/frog-school/` directly and bump `VERSION` in its `sw.js`. Each game in `games/` is written as a story (`await k.say(...)`, then `await k.ask(...)`), and `kit.js` holds everything they share. The voice is one file of clips, `voice.bin`, indexed by sentence in `voice.js`. A sentence the games can say must be in `lines.js` or in that game's `lines()`, and needs a recording:

```
cd sources/frog-school
export NODE_PATH=$(npm root -g)          # needs Playwright
node lines.mjs > lines.json              # every sentence the games can say
python3 voice.py <voice.onnx> lines.json # records only the new ones; voice.py says where the voice comes from
node robot.mjs                           # plays every game to the end on three screen sizes, making mistakes
node offline.mjs                         # real taps with sound on, then again with no network
```

### Popshot

Popshot is an original first-person shooter, being built one step at a time. So far it has five guns, each with five parts to buy and six finishes to earn in the armoury, five killstreaks, five moving targets, three places to play and duels between two phones. It is meant for adults (blood and realistic guns). It is plain JavaScript with no build step, so edit `apps/popshot/` directly and bump `VERSION` in its `sw.js` and in `app.js`.

`rules.js` holds every number and sum and never touches the screen; `KNOBS` there is also what the tuning panel shows, `GUNS` holds each gun's numbers and parts, and `STREAKS` the kills each streak takes. `app.js` runs the player, the gun's movement, the targets and the menus. `armoury.js` is the armoury (scene, part cards, buying and finishes; the finishes themselves are drawn in the gun material in `gun.js`, in the order of `FINISHES` in `rules.js`), and `loading.js` the loading screen. `duel.js` is the two-phone duel and `net.js` pairs the phones through [pf-link](sources/pf-link/README.md): each phone is in charge of its own player, a hit counts where the shooter saw it, and `BUILD` in `net.js` must match `VERSION` in `sw.js`, so phones on different versions don't pair. `parts.webp`, `guns.webp` and `loading.webp` are pictures taken from the game's own models: run `node pictures.mjs` in `sources/popshot` again after changing a gun. `gun.js` builds the L85A2, the hands and the shared gun material; `guns.js` has the M4A1, MP5, Remington 870 and Kar98k with their reload movements, `streaks.js` the killstreaks, `layout.js` the touch buttons and their editor, `people.js` the figures, and `solid.js` blends rods into smooth meshes for both. `room.js` lists the blocks and lamps of each place, `arcade.js` builds the penny arcade and its machines, `desert.js` builds Saffron Yard, an original desert dye works laid out for duels, and `signs.js` paints their signs and screens. `look.js` finishes the picture (glow, colour curve and the reflections captured from each place), in a full look and a fast one that phones drop to by themselves when they fall behind. `fx.js` has the flash, smoke, blood, marks and casings, Touch has three control styles (`STYLES` in `app.js`): easy aims and fires by itself, one button raises the sights and then fires, manual leaves both to the player. `assist()` there slows the view near a target, follows it and pulls onto it. `input.js` turns touch, controller and mouse into the same few numbers, and `sound.js` makes every sound in the browser.

Each place's light is worked out ahead of time into `range.bin`, `arcade.bin` or `desert.bin`, plus a fine `.sheet` of lamp light and shadows indoors (the desert's sun is drawn live instead), so bake again after moving or reshaping anything in it:

```
cd sources/popshot
npm install
npm run bake               # every place, about six minutes
node bake.mjs arcade       # just one
npm run vendor             # the cut-down Three.js, after changing three-entry.js
npm test                   # checks the sums against the spec
```

Open `apps/popshot/?demo` to drive it from the console through `window.__pop`.
