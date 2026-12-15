> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Supplemental independent source audits

These two fresh-context audits preceded the canonical five-stage run. They are not counted as formal stage completions. Both reviewers confirmed actual source access and no inherited parent conversation. Both inspected source only: no edits, tests, services or commits. The records below preserve their findings; proposed checks were not executed.

Source root: Classwork. Candidate files `prototypes/02-combat/circular/round.js` and `cargo-service.js` were unfinished and not wired into runtime at audit time.

## Cargo/state reviewer — goldfish_cargo_current

| ID | Severity | Finding and source | Required correction/check |
|---|---|---|---|
| CA-1 | P1 | Docked passengers survive carrier destruction, abandonment and self-destruct. round.js:19,36,39,83 calls sim._kill on docked units; sim.js:780–785 accepts only alive. | Explicit authoritative carried-ship loss; test exact release/destruction boundary and one loss per hull/cargo. |
| CA-2 | P1 | Fatal drain at round.js:62 continues to extraction at :65–68, overwriting death with extracted state; cargo-service.js:49–53 credits it. | Stop alive-only work after death; test zero-energy on ascent-completion tick. |
| CA-3 | P1 | Commit validation checks only round ID (cargo-service.js:32–34), then replaces checkpoint/completion (:56). Operation deduplication does not reject reordered distinct IDs or stale owners. | Fenced owner generation, monotonic previous revision and effect identity; test tick 11 followed by 10, stale owner and late post-completion commit. |
| CA-4 | P1 | Finite orbital capacity exists and is checked for purchases (:11,21), but extraction (:49–53) bypasses it. | Space reservation or durable pending overflow; test 990/1000 plus 60, concurrent settlements and expansion/retry. |
| CA-5 | P1 | New round replaces crystals wholesale (cargo-service.js:26), while round.js:22–25 recreates natural pools. | Persistent location stock separate from round lifecycle; test depleted/partial natural stock and wrecks across rounds. |
| CA-6 | P2 | Begin checks at least one Rook, not the requested total; duplicate hold IDs overwrite state (cargo-service.js:27–30). | Atomic full manifest validation, sufficient stock and unique identities; failed begin changes nothing. |
| CA-7 | P2 | InventoryStore.operation returns original result on retry; round.accept blindly installs it (round.js:93). | Monotonic state revision; test delayed old response after newer commit without projection regression. |

Unfinished integration gates: live state/one-shot flags mutate before acknowledgement; retained pending batches, checkpoint validation/restoration and lost-ack recovery are absent. The single `world` row and shared request subject do not establish partitioned/fenced cargo workers. Docked/extracted states are absent from existing simulation and snapshot codec. `startCargoService` defaults to memory; disk durability depends on actual launcher configuration.

Policy/model boundaries: enforce test-only unencumbered cargo admission instead of treating failed contract lookup as no contract. Fixed 400/100 hull values are a test-material model, not mounted-part provenance. Full survival of already-mined cargo and overflow disposition require explicit rules.

## Gameplay reviewer — goldfish_game_current

| ID | Severity | Finding and source | Required correction/check |
|---|---|---|---|
| GA-1 | P1 | Same docked-destruction failure as CA-1; active predicate round.js:88 can keep the round open forever. | Test carrier loss before/at/after release, aboard self-destruct and abandonment. |
| GA-2 | P1 | New docked/extracted states are not excluded by sim._think (sim.js:1195–1206,1479), not encoded by snapshots (:1663–1664,1838), and rendered by Canvas's non-crystallized filter (combat.html:1563–1595). | Integrate lifecycle across physics, full/delta transport, GPU and Canvas; prove no independent docked movement or orbital surface presentation. |
| GA-3 | P1 | Same fatal-drain extraction failure as CA-2; a dying Rook may also emit another mining grant (round.js:72–77). | Test death on both mining and extraction boundary with no post-death effects. |
| GA-4 | P2 | Unload removes passenger membership immediately at 26-unit offset (round.js:29–30), before carrier radius clearance; timer alone completes unloading (:63). | Define actual clearance boundary; impede exit, destroy carrier either side of clearance; verify three exits and immediate/60/120-second schedule. |
| GA-5 | P2 | Dock hardcodes own carrier (round.js:44–47), so consenting rescue after own carrier departure/loss is unavailable. | Explicit target carrier and request/acceptance; deny unapproved docking and rescue after abandonment. Missing required slice feature, not current live regression. |
| GA-6 | P3 | Zero-stock crystals remain in state/view (round.js:75,94; cargo-service.js:37–39). | Tombstone depletion for persistence while excluding visible depleted crystals; test contested final stock. |

Integration remains absent: server.js:205 only calls sim.step; circular-lobby.js:57 restarts the fighter scaffold. Round reset, insertion and orbital UI are not implemented. Advanced contracts/insurance/AI are deliberately deferred and not defects. Rook-role restriction and once-only hull conversion match the stated direction, but no runtime/renderer/distributed acceptance was performed.

## Shared recommendation

Resolve the lifecycle/API failures and define the fenced commit/recovery contract before wiring the candidates into R15. Preserve these source findings alongside, not in place of, the canonical specification review. No finding is closed by this record.
