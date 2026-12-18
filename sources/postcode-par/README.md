# Postcode Par 3D

Golf on your own streets, now as a model village. Type any UK postcode (or use your location) and the ~900 m square around it becomes a 9-hole course: real houses, roads, parks, woods and rivers from OpenStreetMap, built as a little diorama on a wooden board.

Same postcode = same course, and `?pc=SW1A1AA` links open a course directly.

## How a hole plays

- **Sunlit corridor = in play.** Each hole's fairway is lit by a warm low sun; the rest of town sits in cool shade.
- **Half-shade band (about 15 m) = rough.** Playable, but shots go shorter and the ball rolls less.
- **Full shade = out of bounds.** So is water, and getting stuck on a flat roof: one penalty stroke and a drop at the nearest in-play point.
- The ball can fly over the shade; only where it finishes counts. Holes are picked to bend round blocks, so there's a safe route round the corner or a shortcut over the rooftops.
- Sloped roofs throw the ball off; walls and chimneys deflect it; trees slow it or knock it back.
- **Built-up streets are kinder.** Each hole measures how built-up its route is (share of buildings within 25 m). Dense terraced holes get up to a third more fairway, and long shots there sway later and less. A hole that bends round a block with roofs in the straight line takes its par from the walk-round route, so a dog-leg par 3 becomes a par 4.
- **Built-up towns lay out differently.** When the middle of the board is mostly terraces, holes there favour bends less, greens and tees keep up to 10 m clear of houses, and the fairway narrows less before the green. Open towns lay out exactly as before.
- **Free drop off a wall.** If the ball stops against a building too tall to chip over, a "Free drop" button moves it to the nearest spot 5 m clear of walls, never nearer the hole, with no penalty.

## Controls

- **Touch the ball, drag back and let go** (catapult). Only a drag that starts on the ball (the pulsing ring) takes a shot; dragging anywhere else looks around. The camera keeps the ball about two thirds down the screen, above the info bar and clubs. While you pull back for a shot, the camera eases back and widens its view just enough to keep the landing spot, its sway ring and its label about a third of the way down the screen, clear of the top bar. It pulls back rather than rising, because from higher up a far spot climbs the screen. If the landing label sits on the pin flag, the flag fades so the label reads. Dragging anywhere else turns the view, and it sticks to your finger, swinging round the ball on a circle. Whichever way a swipe goes first decides what it does: sideways turns, up and down tilts, so a sideways swipe never drifts the height. A flick keeps turning for a moment after you let go (half its speed, slowing to a stop, at most about 55°), and a tap catches it. Twist two fingers to turn as well. Drag slowly for fine aim. Slide up past where you started (or back onto the ball) and let go to cancel.
- **Long shots sway, and settle if you hold still.** Above about half power the target drifts around a ring that grows with power (and from the rough). Hold your finger still and the ring halves every 0.35 s (to a tenth), so a patient shot is a precise one; move and it opens up again. Short shots and gentle putts stay steady; putts snap onto the pin when you're within a hair.
- **Hole intros.** Each hole opens with a 4 to 6 s orbit around it, from tee to pin, ending behind the tee. Any tap skips it. (Skipped in `?test` runs unless the URL also has `&intro`.)
- **Stars.** Every hole earns stars: three for a birdie or better, two for par, one for a bogey or worse, and none for a pick-up. The best stars for each hole are kept for each postcode (`pp-stars` in localStorage). The hole card shows them with a Retry button, and the scorecard totals them ("25 of 27 stars on this course").
- **Secret hole.** Every course with a named landmark (a pub, church or similar) hides an unmarked cup on open ground beside it. The flyover drops a hint. Sink a ball in it during the round and it costs no stroke; the ball comes back to where you hit from, and the scorecard unlocks a bonus hole from the nearest tee to the hidden cup, named after the landmark. Found secrets are kept for each postcode (`pp-secret-<postcode>`).
- **Postman's Round.** A time trial over the nine holes, started from the fly-over. The clock runs only while you're playing (aiming, the ball moving, waiting for a drop), never during the walk between holes, the hole cards or the pause menu. Every shot over par on a hole adds 10 seconds. There are no hole orbits or Retry buttons, the secret cup is switched off, and your normal saved round is left alone. The best time is kept for each postcode (`pp-postman-<postcode>`) and shown on the fly-over button.
- **Daily postcode.** The menu has today's postcode: the same course for everyone on the same UK date, picked from a fixed, shuffled list of about 110 town and city centres across England, Wales, Scotland and Northern Ireland (`src/daily.ts`). It turns over at midnight UK time. Any course at today's postcode counts as the daily, however you get there. Your first finished round of the day is the one that's kept (`pp-daily`). The scorecard and the menu card show it as a row of squares (🟩 birdie or better, ⬜ par, 🟧 bogey, 🟥 worse, ⛳ hole in one, ✖️ pick-up) with your streak of days in a row (🔥), and the next postcode's countdown. There's no server: results and streaks stay on the device.
- **Friend challenges.** "Challenge a friend" on the scorecard shares a link that carries your name and hole-by-hole card (`?pc=…&c=…`, or `?daily=N&c=…` for the daily). Whoever opens it sees "Sam challenges you: beat 32 (+1)" on the fly-over. Each hole card says what Sam took there and who's ahead, and the scorecard puts Sam's column next to yours with the verdict and a "Send it back" button. Postman's Round shares your time the same way, and a time challenge puts Postman's Round first on the fly-over. Your name is asked for on the scorecard and remembered (`pp-name`). A daily challenge from another day opens today's daily instead, and a link mangled by a chat app just opens the course.
- **Putting and holing out.** With the putter the camera drops low behind the ball (about 3 m up, 8.5 m back) and looks along the line to the cup. As a putt or chip rolls up slowly near the hole, the flagstick lifts out and fades. When the ball drops, the camera cuts to a close-up of the cup with the ball sitting in it, and the card follows 1.8 s later.
- **Power band.** With the driver or wedge, 85% of a full pull already gives the club's full carry. Pull past that and you're in the power band: a buzz, a gold power ring and ⚡ on the landing label. It adds 12% more carry, and the target runs round a fixed figure-eight (1.6 s a lap). The loop is 70% the size of a normal full-power sway, with less forward-and-back. Hold your finger still and it homes in over about two seconds, down to 15% of its size (from about 26 m side to side to about 3 m on a full drive), with a click when it's locked. You can still let go early where the loop crosses itself, since it's straight and on distance there. Ease back under the band to calm it the normal way.
- **The pin is always on screen.** While you can see the flag, a red tag over it gives the yards to go. When it's off screen or behind you, a red badge sits on the screen edge (clear of the HUD and mini-map) with an arrow pointing the way; tap it to turn and face the pin.
- **Look.** Cream "postcard" panels with navy text, postbox red for the main action and sunshine yellow for rewards, in the rounded Fredoka font (bundled, so it works offline). The pause menu is a settings list with switches.
- **Colours.** The 3D town is brighter to match: neutral tone mapping instead of ACES (which greyed everything), a blue sky, greener grass and trees, bluer water, and building walls and roofs pushed about a third more saturated (`vivid()` in map.ts). With the putter the aim preview shows just the roll line and label, no landing ring.
- While aiming you see the flight, the bounce points and a landing marker: white = fairway, orange = rough/roof/trees, red = out of bounds, water or flat roof.
- **Sound and vibration.** Every sound is made in code while it plays (`src/audio.ts`: filtered noise and simple oscillators), so there are no recordings and nothing to license. Each club has its own strike, and the strike gets louder the harder you hit. Landings sound different on turf, greens, tarmac, sand, slate and flat roofs, brick and bark, leaves and water. The roll hisses with the ball's speed and the surface. In the cup the ball rattles, plunks and gets a short chime, brighter for a birdie or better. Underneath sits a quiet street ambience: a breeze that follows the live wind, distant traffic (quieter at night), birdsong by day and rain hiss when it's raining. A soft limiter stops a pile of bounces from clipping. Each sound's level was set by rendering it offline and measuring its peak. Phones that support vibration buzz on the strike (harder for more power), on the first landing (a different pattern for each surface), off walls and roofs, in the power band and when you hole out. The pause menu has Sound, Street sounds and Vibration switches (`pp-muted`, `pp-amb`, `pp-haptics`). Vibration only shows where the phone supports it: Android yes, iPhone no, because Safari has no web vibration. Audio starts on the first tap, as browsers require, and pauses while the app is in the background.
- **Tap while the ball is in the air** for backspin.
- **Wedge → Punch** hits it low and running, under the trees.
- **Real hills.** Ground heights come from Open-Meteo's elevation API (Copernicus 90 m DEM: one request, 10×10 samples over the board), smoothed and exaggerated 1.6× like a model (capped at 32 m of relief). Houses sit on the slope with walls down to their lowest corner, rivers follow the valley, rolling balls are pulled downhill and bounces kick off the slope. If the lookup fails the board is flat. Heights are cached with the course.
- **Greens you can read.** Holes avoid steep hillsides for greens and tees; greens keep gentle real slopes (eased to at most 2.5 %) and tees are levelled. Chevrons on the green point downhill, and near the pin the bar under the course reads it for you ("2% uphill, breaks right").
- **Rounds survive the phone.** The round in progress is saved after every shot (and when the app goes to the background). Reopening the postcode offers "Carry on · hole N" or a new round; the menu shows which hole you're on.
- **Live weather** (Open-Meteo, no key): real wind pushes the ball in flight and bends the preview, rain and snow cut the roll, plus rain/snow, cloud and night lighting. The chip under the buttons shows the wind relative to your view; tap it for details. Turn it off in the menu.
- **Light** setting (menu): *dusk after dark* (default: real time of day, but night is softened to a warm dusk), *real time* (full dark night), *always day* or *always dawn/dusk*. Saved on the device.
- Swipe anywhere away from the ball to look around, pinch to zoom. The **map button explores**: drag to move anywhere on the board, pinch to zoom, twist to turn; tapping the mini-map jumps there. The flag button comes back to the ball, facing the pin.
- **Hedges, walls and fences** from OpenStreetMap stand in the village. Hedges swallow the ball (a rolling ball stops dead, a flying one drops in, and it plays from there as a heavy lie), walls and fences bounce it back, and railway lines are fenced off. Chip over them with the wedge. They're cleared from greens and tees.
- **Real roof shapes.** Roofs follow OpenStreetMap's `roof:shape` where it's mapped (gabled, hipped, half-hipped, pyramidal, lean-to, gambrel, mansard) and `roof:material` (slate, tiles, metal, thatch…), otherwise a mix of gables, hips and half-hips. L- and T-shaped houses, like a terrace with its back outrigger, get a pitched roof on each block, meeting the main roof in a valley, instead of a flat lid. Terraces carry their chimney stacks on the party walls, chimneys have pots, and long ridges have ridge tiles. The ball bounces off exactly the roof you see.
- **Gardens and street trees.** Each house gets a back garden (striped lawn, patio, panel fences between neighbours, a hedge or wall at the end, shrubs, sometimes a shed or a tree) and, where there's room before the pavement, a front garden with a path and a low wall or hedge that's the same all along the row. Some residential streets get trees on the pavement edge, and `natural=tree_row` lines from the map are planted as real trees. The garden dressing is scenery only: it's kept out of every hole's fairway and rough and the ball passes through it, so holes play exactly as before. Battery saver keeps the lawns and fences but plants fewer shrubs and skips the small roof details.
- **Softer light.** Shadows have soft edges, and a baked ambient occlusion pass darkens the ground where it meets houses, walls, hedges and tree canopies, and the foot of every wall, so buildings sit in the street instead of floating on it. At dusk and night, more and more windows light up in warm amber (the odd one blue from a telly), with a faint glow on the brickwork around them, and street lamps throw warm pools on the pavement. The occlusion is painted into the ground once when the course is built, so it costs nothing while you play.
- **Ball flight.** The ball leaves a tapering ribbon trail that fades out behind it. Flight is quick: the ball keeps the same arc and lands in the same spot, but plays 2.6 times faster than real time while it's in the air (about 1.4 s for a full drive), and the bounces and roll play at normal speed. On a clear lofted shot the camera doesn't chase the ball. It goes ahead and frames the landing spot from behind and above, so the ball drops into a view that's already set, and it hands over to the follow camera once the ball lands. Punch shots, and shots that will clip a tree, wall or roof first, use the follow camera from the start. That camera rides along at a steady distance, swings round to follow where the ball is really going, climbs with it and looks ahead as it drops. A proper landing kicks up tumbling flecks of grass (with a clod or two of earth), dust, sand or spray, and a ring spreads across the ground. Battery saver keeps a shorter trail, fewer flecks and a lighter shadow filter. None of this changes the physics: holes play exactly as before.
- **First-hole tips** walk new players through pull back, fine aim, holding still and the power band, slide-up cancel, backspin and the sunlit fairway. Skip them, or bring them back from the menu.
- The landing marker says it with **shape as well as colour**: solid ring and ✓ = fine, dashed ring and ⚠ = caution, ring with a cross and ✕ = penalty.
- Menu: sound, the miniature blur (tilt-shift, off unless you turn it on) and a battery-saver detail level.

## Run it

    npm install
    npm run dev              # http://localhost:5173
    npm run build            # type-check + standalone PWA in dist/
    npm run forge -- ../.. v3   # rebuild apps/postcode-par/ in the PocketForge repo with cache version v3

Bump the version each time you pack (v1 was the 2D game, v2 is the first 3D build).

## Tests

The tests run headless Chromium (Playwright for Python, SwiftShader WebGL) at a 390×844 phone size, with api.postcodes.io and Overpass mocked by synthetic towns in `test/fixtures/`:

    python3 test/make_fixtures.py         # rebuild the fixtures (Testbury: grid, park + pond, wood, river + bridge, terraces; and a dense terraced town)
    npx vite --port 5199 &
    python3 test/run_tests.py              # screenshots in test/out/

`python3 test/docs_shots.py` retakes the screenshots in `docs/` (2× phone size, full detail).

The tests check course generation, ball physics (club carries, backspin, punch, roofs, walls, water, trees), aim preview and cancel, out-of-bounds penalties and drops, a full 9-hole round for each town, the scorecard and best score, the course cache and the deep link.

Add `?debug` to the URL for a frame-rate readout (fps, worst frame, draw calls, triangles, pixel ratio, detail level, course build time and whether it ran in the worker). `?noworker` builds on the page instead of the worker.

`window.__pp` exposes the running game for testing and tuning (`autoShot()`, `physTest({...})`, `debugCourse()` for a top-down picture of every corridor).

## Code

- `src/geo.ts` – postcodes.io lookup (with outcode fallback and reverse geocode) and the Overpass query with endpoint fallbacks (from v1, plus single trees)
- `src/map.ts` – terrain from elevation (`makeTerrain`), OSM classification, multipolygon rings, the 1 m surface mask, buildings (heights from `height` / `building:levels`, gable/hip/flat roofs, chimneys, terraces), trees, ground heights
- `src/course.ts` – seeded 9-hole layout (Dijkstra over walkable ground, prefers dog-legs), routed fairway corridors, the per-hole zone grid, hole names, road routes for the camera glide
- `src/build.ts` / `src/worker.ts` – turns cached map data into a course (mask, holes, terrain, houses, trees, map art) in a Web Worker, falling back to the page
- `src/physics.ts` – ball flight, bounces off ground/roofs/walls, trees, v1's surface rolling, penalty drops
- `src/scene.ts` – Three.js village: merged per-tile building meshes with near/far detail, instanced trees, sunlit-corridor shader, flags, preview, tilt-shift
- `src/art.ts` – the baked 2D map art used as the ground texture
- `src/weather.ts` – Open-Meteo current conditions → wind vector, wet/snow, sky
- `src/store.ts` – recent courses + best scores (`pp-recent`, same as v1) and the IndexedDB course cache
- `src/main.ts` – game flow, camera, input, HUD, mini-map, scorecard

Map data © OpenStreetMap contributors (ODbL). Postcode lookup by postcodes.io.
