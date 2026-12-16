# Lemonade Inc. tests and spare art

The game itself is plain JavaScript and lives in `apps/lemonade-inc/` with no build step. Edit it there.

This folder keeps what isn't served to players:

- `tests/`: gameplay and asset tests (Node 22+, no install needed). Run `npm test` from this folder.
- `vector-art.mjs`: the older SVG scenes and characters, kept as fallback art.
- `animation.json`: frame layout of the HD sprite sheets in `apps/lemonade-inc/assets/hd/`.
- `RESEARCH_NOTES.md`: the genre research behind the game, and how it was kept independent of the original Lemonade Tycoon.
