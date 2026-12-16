# PocketForge

A VibeLab collection of small installable PWA games and apps.

**Live:** https://simondoescode.github.io/pocketforge/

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
   `type` is `game` or `tool`.
5. Commit. The app goes live at `https://simondoescode.github.io/pocketforge/apps/<slug>/`.

## Apps with a build step

Some apps (like Swarmfall) are built from a source project kept in `sources/<slug>/`. The built files in `apps/<slug>/` are what gets served. For Swarmfall:

```
cd sources/swarmfall
npm install
npm run forge -- ../.. v2    # rebuilds apps/swarmfall/ with cache version v2
```

### Lemonade Inc.

`apps/lemonade-inc/` is a plain-JavaScript copy of [Lemonade-Inc.-](https://github.com/simondoescode/Lemonade-Inc.-) and needs no build. That repo stays the source and keeps its tests. To pull in changes, copy `index.html`, `style.css`, `app.mjs`, `engine.mjs`, `scene.mjs`, `stand-art.mjs` and `assets/` across (keep the PocketForge `<script>` block at the end of `index.html`), add any new files to `FILES` in `sw.js`, and bump `VERSION`.

## Rules of thumb

- **Each app is self-contained.** No shared JS or CSS between apps, so each one installs and runs offline by itself.
- **Use relative paths only** (`./`, `icons/...`), never `/`, because the site lives under `/pocketforge/`.
- **Bump `VERSION` in `sw.js`** whenever you change an app, or installed copies will keep the old cached files.
- **Updates:** the hub's refresh button (it also checks by itself when you open the hub) asks every installed app to update, shows what's new or updated, and badges those cards. Inside an app, the snippet from `_template/index.html` shows a "New version ready · Reload" button when an update lands. Keep that snippet in new apps.
- Each app's manifest and service worker are scoped to its own folder, so every app installs as its own home-screen icon.
