# AMANN ASSAULT — R13: Orbital Navigation Restoration

**This is a separate R13 preview, not an R12 replacement or a complete MMO.**

### Windows start
1. Extract this ZIP into a **new folder**, not on top of your R12 installation.
2. Install **Node.js 22+** if not already installed.
3. Double-click `Classwork/START_R13_PREVIEW.bat`.
4. Open `http://127.0.0.1:8092` in your browser.
5. Leave the command window open during play, Ctrl+C to stop.

### Test the fixed drop flow
- Your starter hold contains a fighter, mining craft, and energy cells.
- Click **Commit owned loadout → Orbit**.
- Click a desired location on the planet; the target marker changes.
- Click **Align Automatically**, or click **Advance Orbit +10s** until the launch window is ready.
- Click **Enter Drop Corridor** to begin the EXISTING local descent prototype; or use **Auto-align & Launch** for a single reliable action that cannot miss the moving window.
- Mission and cargo progress save automatically in the R13 local profile DB.

### Important caveats
- R13 saves to `Classwork/data/r13-preview.sqlite`. It does **not** touch R12 `persistent-preview.sqlite` unless someone manually overrides `INVENTORY_DB`.
- If port **8092** is in use, close the old R12 preview server before starting the R13 preview.
- The current descent is still the old local corridor model; **the user-requested seamless shared-world flight is future development**.
- Browser and live-server verification on the owner's Windows device remains necessary. Tests here ran on Linux/Node 22.
- No public multiplayer authentication or internet hosting. **Only run on local loopback**.
- Do not install this ZIP over the owner's known-working R12 system.

### Developers
- `npm run test:orbit:r13` — new navigation, persisted mission, HTTP tests.
- `SEATS=2 npm test` — inherited main suite assumes two seats.
- `npm run test:inventory`, `npm run test:mission`, `npm run test:fleet`, `npm run test:weather:geo` — baseline regressions.
- `docs/R13_ORBITAL_RESTORATION.md` — implementation details.
- `docs/R13_ROADMAP_EXECUTION.md` — incremental roadmap status and module contracts.
- `docs/MASTER_GAME_BIBLE_R13.md` — consolidated game design to date.

R12 source and saved data remain a separate rollback. This ZIP is the new deliverable; not a claim of a production MMO.
