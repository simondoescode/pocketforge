# Swarmfall

A tower defence and survival game played on your real town. Secure buildings by day and put guns on their roofs. At night, HALO hunts for you with drones that each think differently.

## How HALO hunts

- HALO starts knowing only your district. It keeps a suspicion map: lit buildings you hold, gunfire, squads seen in the open and working phone masts all add to it.
- Scouts search the hottest spots. A building watched for two seconds, a muzzle flash seen, or a building hit becomes *confirmed*. HALO remembers confirmed buildings between nights.
- Attackers only strike what HALO has confirmed: guns that just fired first, then squads it has tracked, then other buildings, the HQ last.
- Drone types: scouts (search, flee when hurt), strikers (dive low behind buildings), haulers (follow roads, drop swarm pods), swarms (flock and split around guns), hunters (heat vision against squads outdoors), jammers (shut down guns), and the Mothership (HALO learns twice as fast while it flies).
- Guns have three fire modes: fire at will, return fire, hold fire. Line of sight comes from a height map of the town, so buildings block shots, sight and drones' view.
- Squads are three named people who fight back, hide indoors, heal with medkits, and die for good. Radio from the HQ, or find survivors, to recruit more.
Map data © OpenStreetMap contributors (ODbL).

## Run it

    npm install
    npm run dev        # http://localhost:5173 (also on your LAN, so you can open it on your phone)
    npm run build      # installable PWA in dist/ - host it anywhere static (GitHub Pages, Netlify, your VPS)

`VITE_SINGLE=1 npm run build` makes a no-service-worker build in dist-single/.

## Stack

- TypeScript + Vite 8, installable PWA (vite-plugin-pwa / Workbox; town data cached for offline replays)
- Three.js 0.187: the town is built as a 3D diorama straight from OSM data (no map tiles)
- OpenStreetMap via Overpass (map data) and Nominatim (place search) - no API keys
- No basemap tiles: the whole town is drawn from raw OSM data

## How OpenStreetMap becomes the game

| OSM data | In game |
| --- | --- |
| `building=*`, `building:levels`, `height` | Real footprints at real heights. Roof height sets each rooftop gun's range |
| `roof:shape`, `roof:colour`, `roof:material` | Gabled, hipped, pyramidal and domed roofs in their mapped colours |
| `building:colour`, `building:material` | Wall colours (brick, stone, render, glass...) |
| `building:part` (+ `min_height`) | Multi-part landmarks: cathedral naves, towers and spires, castle keeps |
| `name` + `historic` / `tourism` / civic amenities | Landmark labels; memorials and monuments get a marker |
| shops and amenities inside buildings | Building roles with their own loot (pubs, chemists, supermarkets...) |
| `highway=*` + `name` | Roads at real widths with pavements and markings, street names, and the A* routes squads walk and drones fly |
| `power=*`, `man_made=mast` | HALO's network: substations and masts are where waves come from |
| woods, parks, water, rail, trees | Scenery; tree cover hides squads from spotter drones |

### Loading a town without network access

On openstreetmap.org, zoom to a town centre, tap **Export**, then **Export** again to download `map.osm`, and open it from the start screen.

## Code

- `src/world.ts` - Overpass query, .osm file import, OSM parsing into game roles, the demo village
- `src/graph.ts` - road and footpath network with A* routing
- `src/game.ts` - the game: days, squads, securing, towers, drone waves, balance numbers
- `src/town.ts` - builds the 3D town: walls with windows, roofs, roads, trees, lamps, labels
- `src/units.ts` - low-poly drones, people, towers, HALO sites and effects
- `src/detail.ts` - detail levels: how finely to draw, measured once while loading and lowered if play is slow. Level 1 is the look on phones; level 0 adds corner shading and bloom. Set by hand with the Graphics button. `swarm.setLevel(n)` in the console tries one
- `src/main.ts` - renderer, camera, lighting, picking, HUD and UI
- `sim/balance.ts` - bots that play the demo to check difficulty (`npx tsx sim/balance.ts`)

`window.swarm` exposes the running game in the console for testing and tuning.

## Ideas for next steps

- Sound, and a short guided first night
- Saves in IndexedDB; a daily seeded town with a shared leaderboard
- HALO counter-attacks on towers (haulers that target guns), more drone types
- Building:part support for castles' walls; more landmark shapes (stations, bridges)
