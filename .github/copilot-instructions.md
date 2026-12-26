# Copilot instructions for PocketForge

PocketForge is a collection of small installable PWA games served as static files from GitHub Pages under `/pocketforge/`. Each app lives in `apps/<slug>/` and is self-contained.

## General rules
- Apps are plain JavaScript ES modules with **no build step**, unless the app has a source project in `sources/<slug>/`. Don't add frameworks, bundlers or npm dependencies to plain-JS apps.
- Every app has its own `sw.js` offline cache. When you change any file in an app, **bump `VERSION` in that app's `sw.js`**, and add any new file to its `FILES` list.
- Keep apps working offline. Don't load anything from a CDN or another site at runtime.
- The phone's back button is handled by the back snippet in each app's `index.html`, through `window.pfBack` (see the README). Give every new screen a way back there, and don't call `history.pushState`.
- Tests aren't required, and the owner doesn't want tests to block changes. Check your work by running the app instead.
- Write player-facing text in British English.

## Broadside (`apps/broadside/`)
Broadside is Battleships with anime mech warships and split-screen battle cutscenes.

- **Pixel art in code.** Everything is drawn on one canvas, 240 px wide (height 414–560 to fit the phone), and scaled up by a whole number with smoothing off. There are no image files except the icons. Use the helpers in `gfx.js` (`R`, `px`, `poly`, `disc`, `line`, `sprite`, `put`, `text`). Always draw on whole pixels: no anti-aliased canvas paths, no `arc()` fills, no fractional scaling.
- **Font.** The 5x7 bitmap font in `gfx.js` is uppercase only and 6 px per character. Keep text within the 240 px width, using `wrap()` where needed. Add a glyph to `G` before you use a new character.
- **Colours.** Ships and portraits use colour roles (`A a s C c G D d Y W`) from `FACTIONS` in `ships.js`. Use the roles, not hard-coded colours, so each fleet keeps its own paint.
- **Files.** `game.js` has the screens, input and battle flow. `scenes.js` has the battle and power cutscenes. `ships.js` has the ship sprites. `portraits.js` has the commanders. `rules.js` has the board. `ai.js` has the computer player. `campaign.js` has the missions and dialogue. `audio.js` has the synth sound effects. `net.js` handles two-phone play through `pf-link.js`.
- **Versions.** When you bump `VERSION` in `sw.js`, set `BUILD` in `game.js` and `net.js` to the same value, so two phones on different versions refuse to pair.
- **Two-phone protocol.** The messages are `ready`, `start`, `act`, `res`, `ping`, `pingres`, `patch`, `rematch` and `bye`. If you change one, change both the sender and the receiver.
- **Keep it original.** The look borrows the general style of classic GBA war games, such as split-screen battles and commander portraits. Never use names, characters, art or music from existing games.
- **Checking your work.** Serve the repo root (for example `python3 -m http.server`) and open `/apps/broadside/?demo`. This exposes `window.__bs` (`go`, `Battle`, `Board`, `battleScene`, `powerScene`, `playScene`, `settings`). Add `&local` and open two tabs to try two-phone play without WebRTC. Check at a phone size such as 390x844.
