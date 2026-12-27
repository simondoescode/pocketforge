# pf-link

The connection layer for PocketForge local multiplayer games. Phones in the same room pair by scanning QR codes, then talk directly over WebRTC. There is no server: everything runs from GitHub Pages.

`pf-link.js` here is the canonical copy. Apps are self-contained, so each game keeps its own copy (Edge Pong has one in `apps/edge-pong/`). Copy it again when you change it.

## How pairing works

1. The host makes an invite and shows it as a QR code. The code is a link to the game (about 180–280 characters), with the pairing details after `#j=`.
2. The guest scans it, with any camera app or from inside the game, and shows a reply QR code.
3. The host scans the reply from inside the game. The phones connect, both phones show the same 4 emoji, and the host confirms.
4. For every extra guest, the host relays the setup of guest-to-guest links over the existing links, so the room becomes a mesh with no extra scans. Pairs that can't link directly keep relaying through the host.

Each QR code carries only what WebRTC needs (ICE username and password, DTLS fingerprint, up to 4 local addresses), packed as bytes. Replies are Base45-encoded for QR alphanumeric mode, and invite links use Base32, which has no spaces or `%` to break a link. Browsers never send the part after `#` to the server. The same bytes also come as a `pf1.` copy code for pasting.

No STUN or TURN servers are used, so phones must share a network: the same Wi-Fi, or one phone's hotspot (no internet needed).

## One scan, when there's internet

`pf-carry.js` saves the second scan. After the guest scans the invite, it sends the reply to the host through PeerJS's free public server, encrypted with a key made from the invite. With no internet, or if PeerJS is down, the reply is still there to scan. Games never go through the server. It needs `vendor/peerjs.mjs`. Every pf-link game uses it, each with its own copy:

```js
const carry = Carry.wait(invite.text, reply => invite.accept(reply));   // host
if (!await carry.ready) startFrontCamera();                             // no internet: read the reply instead
const stop = Carry.send(inviteCode, reply.text, () => showReplyQr());   // guest
```

Ask the host before admitting a phone that joined this way. A scanned or pasted reply is already a yes.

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
const reply = await room.answer(inviteCode); // show reply.qr. Takes a link, QR text or copy code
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

### Opening from an invite link

Call `PfLink.openedInvite()` once at startup. If a camera app opened the page from an invite, it returns the invite to pass to `room.answer()`, so skip the menu and the scanner. pf-link takes the invite out of the address once the phones connect, the guest leaves or the code turns out bad. Until then a reload joins again, which lets a phone with an old copy of the game update without a new scan.

Draw `inv.qr` with the link part in byte mode and the capitals at the end in alphanumeric mode, or the code gets denser than it needs to be (see `drawQr` in any of the games).

### Rejoining

Save the seat after `welcome` with `PfLink.saveSession(game, { sessionId, seat })`. To rejoin after a drop or reload, pair again with `PfLink.guest({ ..., rejoin: PfLink.loadSession(game) })`: the host gives back the same seat. A reload always needs one new scan, because a fresh page has no connection to signal through.

### Testing without phones

Add `transport: 'local'` to both rooms (Edge Pong: open it with `?local`). Tabs on one computer then pair through BroadcastChannel with the same codes and API.

## Tests

```
npm install
npm test            # codec tests in Node, then real WebRTC rooms in headless Chrome
npm run test:links  # opens each game's invite link on a second phone and pairs
npm run test:scan   # one scan with a local PeerJS server, and two scans offline
npm run test:pong   # two phone-sized pages pair and play Edge Pong end to end
```

The browser tests cover: pairing via both code forms, cancelling a used invite without dropping the guest, emoji match, small, large (gzipped, chunked) and fast messages, delivery order, a 3-phone mesh, commit-reveal catching a changed secret, host migration keeping state, a new host admitting a phone, version mismatch, and the two-tab transport. Set `MDNS=1` to run them with Chrome's masked `.local` addresses, as phones use without camera permission. Set `CHROME=/path/to/chrome` if Chrome isn't at `/usr/bin/google-chrome`.
