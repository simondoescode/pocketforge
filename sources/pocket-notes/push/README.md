# Pocket Notes reminder server

Lets Pocket Notes ring a reminder when the app is closed. Phones give it a list of times, and it sends each phone an empty push when one comes round. The phone then finds the note on its own storage, so this server never sees any words.

It is one file with nothing to install except Node 20 or newer, or Docker.

## Set it up on a VPS with Docker and Caddy

1. Point a subdomain, such as `remind.example.com`, at the VPS.
2. On the VPS:

   ```
   mkdir -p ~/pocket-notes-push/data && cd ~/pocket-notes-push
   curl -O https://raw.githubusercontent.com/simondoescode/pocketforge/main/sources/pocket-notes/push/server.mjs
   curl -O https://raw.githubusercontent.com/simondoescode/pocketforge/main/sources/pocket-notes/push/compose.yaml
   sudo chown 1000:1000 data
   docker compose up -d
   ```

3. Add this to `/etc/caddy/Caddyfile`, then run `sudo systemctl reload caddy`:

   ```
   remind.example.com {
     reverse_proxy 127.0.0.1:8787
   }
   ```

4. Open `https://remind.example.com/health`. It should say `{"ok":true}`.
5. On the phone, open Pocket Notes, then the menu, **Closed-app reminders**. Type the address and tap **Turn on**. A test notification should arrive within a few seconds.

Without Docker, run `node server.mjs` under systemd instead.

## Good to know

- Keep the `data` folder. It holds the key phones subscribed with, and if it is lost, each phone has to turn reminders on again.
- Settings are environment variables: `PORT`, `HOST`, `DATA`, `SITES` (web addresses allowed to use it, separated by commas), `CONTACT` (a web address or `mailto:` that push services can use to reach you) and `MAX_PHONES`.
- It only sends to Google, Mozilla, Apple and Microsoft's push services.
- If a push fails it tries again, waiting longer each time, for up to a day.
