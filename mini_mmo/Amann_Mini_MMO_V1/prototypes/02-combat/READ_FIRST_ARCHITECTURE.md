> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Read first: this code is the old layout (build 66)
The target design and rules live in the repo `docs/` folder:
- `docs/CORE_RULES.md`: frozen rules (one conductor; workers and coordinator keep only their MassDrift jobs; every new feature is a new service; nothing hard-coded)
- `docs/WORK_ORDER_TARGET_ARCHITECTURE.md`: how services should behave and connect
- `docs/WORKER_OFFLOAD_PLAN_2026-12-10.md`: the jobs that must leave the workers (`circular/mining.js`, `circular/sortie.js` crewStep, `circular/deployment.js`, the per-tick fingerprint, the garage fit)
- `docs/TODO_MASSDRIFT_COMPLIANCE.md`: the checklist

Known gaps in this code: `play-shard-conductor.js` and `circular/coordinator.js` hold about 9 conductor jobs; `circular/coordinator.js` has no header comment; restore needs exactly 2 workers; 8 seats and the 128-player cap are hard-coded.
