> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

AMANN ASSAULT — MINI MMO v1 (experimental)

1. Extract this complete ZIP into a NEW folder; keep your previous build and saves.
2. In this folder run npm install if node_modules is not present.
3. Double-click START_MINI_MMO.bat. Open http://127.0.0.1:8083 if it does not open automatically.
4. Join all initial pilots before readying. Use separate browser profiles. Ready in Descent to enter directly.
5. Select carrier: bottom status bar -> Open bay. Select your own Rook and approach the rear of carrier to dock. Ascend, sell/unload, then Descent -> DROP again. Cancel unsold component listings before dropping.
6. Use the same launcher and browser profiles to resume this new world after a normal shutdown. Do not delete SQLite, WAL, roster or trust files.

New world path: .local\mini-mmo-v1. Old checkpoint format is incompatible, so old player inventory does not carry over. Retain existing archives.
Localhost only; fixed roster (log in with your username and password); build 16: new surface HUD, new Orbital Command menu, dock recharge, relaunch of docked ships; not production MMO. 2 GiB free-space guard; no automatic history deletion. Full per-tick storage growth remains. No automatic ship replacement when destroyed.
69/69 automated tests passed on Linux Node 22.16.0; Windows multiplayer, real browser and performance checks remain. See docs\MINI_MMO_V1_2026-11-29.md.
