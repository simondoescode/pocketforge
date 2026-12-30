# Lemonade Inc. tests and spare art

The game itself is plain JavaScript and lives in `apps/lemonade-inc/` with no build step. Edit it there.

This folder keeps what isn't served to players:

- `tests/`: gameplay and asset tests (Node 22+, no install needed). Run `npm test` from this folder.
- `vector-art.mjs`: the older SVG scenes and characters, kept as fallback art.
- `play.mjs`: plays the real page on a phone and a tablet size (needs Playwright). `node play.mjs <folder>` also saves pictures.
- `three-entry.js`, `vendor.mjs`: pack the parts of three.js the game uses into `apps/lemonade-inc/vendor/three.js` (`npm install`, then `npm run vendor`).
- `RESEARCH_NOTES.md`: the genre research behind the game, and how it was kept independent of the original Lemonade Tycoon.
