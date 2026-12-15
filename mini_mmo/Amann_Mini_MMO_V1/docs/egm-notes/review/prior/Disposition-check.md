> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop extraction disposition

The integration plan and game bible agree with the owner’s rule, “Players may extract individually.” One player can leave while the other players continue. The owner has yet to decide whether that player can leave some ships in combat and keep piloting them. GAME-01’s two-ship test belongs to the historical review and becomes an acceptance requirement only if the owner approves that behavior.

One wording ambiguity remains. The bible’s “Player extracts” row assumes a singular “extracted ship.” A scope-neutral check would read, “One player can leave while the others continue fighting. After reconnect and retry, the station has exactly one receipt for the authoritative extraction manifest, including the ships and cargo it records.” This leaves manifest composition open.

The proposed division of authority is consistent with that check. The combat owner determines the extraction outcome and the settlement owner credits the station. GS-03’s recovery test still matters because a replay must preserve the original manifest even if a retry carries a different request ID. This document check establishes agreement on player independence. Runtime settlement and recovery remain unverified.
