# pf-link

The connection layer for PocketForge local multiplayer games. Phones in the same room pair by scanning QR codes, then talk directly over WebRTC. There is no server: everything runs from GitHub Pages.

`pf-link.js` here is the canonical copy. Apps are self-contained, so each game keeps its own copy (Edge Pong has one in `apps/edge-pong/`). Copy it again when you change it.

## How pairing works

1. The host makes an invite and shows it as a QR code (about 110–130 characters).
2. The guest scans it and shows a reply QR code.
3. The host scans the reply. The link opens, both phones show the same 4 emoji, and the host confirms.
4. For every extra guest, the host relays the setup of guest-to-guest links over the existing links, so the room becomes a mesh with no extra scans. Pairs that can't link directly keep relaying through the host.

Each QR code carries only what WebRTC needs (ICE username and password, DTLS fingerprint, up to 4 local addresses), packed as bytes and Base45-encoded for QR alphanumeric mode. The same bytes also come as a `pf1.` copy code for pasting.

No STUN or TURN servers are used, so phones must share a network: the same Wi-Fi, or one phone's hotspot (no internet needed).

## Usage

```js
import PfLink from './pf-link.js';

// Host
const room = PfLink.host({ game: 'bluff-run', build: 'bluff-run-3', maxPlayers: 6 });
const inv = await room.invite();          // show inv.qr as a QR code, or inv.text to copy
await inv.accept(replyCodeFromGuest);     // rejects after 10 s if no connection: suggest a hotspot
room.on('request', r => { showEmoji(r.emoji); r.admit(); /* or r.reject() */ });

// Guest
const room = PfLink.guest({ game: 'bluff-run', build: 'bluff-run-3', name: 'Ann' });
const reply = await room.answer(inviteCode); // show reply.qr
room.on('paired', emoji => showEmoji(emoji));
room.on('welcome', ({ seat }) => {});
room.on('rejected', reason => {});           // 'version' | 'full' | 'declined'

// Both
room.send(seat, anyJson);  room.broadcast(anyJson);
room.on('message', (from, data) => {});
room.sendFast(seat, float32Array);  room.broadcastFast(bufferOrJson);   // unreliable, for real-time
room.on('fast', (from, data) => {});
room.now();                // shared clock in host time (ms)
room.setState(state);      // host only; guests keep the latest for host migration
await room.commit('dice', myDice);  room.reveal('dice');
room.on('reveal', (from, key, secret, ok) => {});
room.on('lost', seat => {});            // host: a guest dropped (seat kept for rejoining)
room.on('host-changed', (seat) => {});  // the host dropped and the lowest seat took over
room.on('closed', reason => {});
```

Messages over 1 KB are gzipped and anything over 12 KB is split into chunks, so state snapshots of any size are fine. Delivery order is kept.

### Rejoining

Save the seat after `welcome` with `PfLink.saveSession(game, { sessionId, seat })`. To rejoin after a drop or reload, pair again with `PfLink.guest({ ..., rejoin: PfLink.loadSession(game) })`: the host gives back the same seat. A reload always needs one new scan, because a fresh page has no connection to signal through.

### Testing without phones

Add `transport: 'local'` to both rooms (Edge Pong: open it with `?local`). Tabs on one computer then pair through BroadcastChannel with the same codes and API.

## Tests

```
npm install
npm test            # codec tests in Node, then real WebRTC rooms in headless Chrome
npm run test:pong   # two phone-sized pages pair and play Edge Pong end to end
```

The browser tests cover: pairing via both code forms, cancelling a used invite without dropping the guest, emoji match, small, large (gzipped, chunked) and fast messages, delivery order, a 3-phone mesh, commit-reveal catching a changed secret, host migration keeping state, a new host admitting a phone, version mismatch, and the two-tab transport. Set `MDNS=1` to run them with Chrome's masked `.local` addresses, as phones use without camera permission. Set `CHROME=/path/to/chrome` if Chrome isn't at `/usr/bin/google-chrome`.
