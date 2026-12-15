# Compliance check (every build, before it is committed)

## Session start (every session, before any work)
1. Read `docs/CORE_RULES.md`, `docs/DECISIONS_REGISTER.md` and `docs/INDEX.md`.
2. Run `node tools/check-doc-index.js` (about a second). If it fails, add the missing documents to the index before doing anything else.

## Before each build is committed
1. **Index:** `node tools/check-doc-index.js` passes. Every new or changed doc has its index row and status.
2. **Decisions:** every new owner decision from the session is in `docs/DECISIONS_REGISTER.md` with an id, date, exact wording and what it supersedes. Any doc it makes stale is marked in the index.
3. **Compliance review:** a Haiku reviewer, briefed from `docs/REVIEW_BRIEF_TEMPLATE.md`, reads the build's diff against the core rules, the register and the settings rule, and writes `docs/compliance/BUILD_<n>.md` with a PASS or FAIL per check:
   - Conductor keeps only its jobs (CR 1); coordinator only starts services and places slots (CR 2); workers keep only MassDrift's combat job plus approved additions (CR 3, CR 10).
   - Every new feature is a new service (CR 4); anything not from MassDrift is labelled our gap-fill.
   - No new hard-coded number: every count, size, limit, timeout, rate and threshold is a setting with a default (CR 14; `docs/SETTINGS_INVENTORY_2026-12-11.md` is the master list).
   - Value only counts once saved with a unique id (CR 15).
   - Nothing contradicts a current decision in the register.
   - **MassDrift first (PRC-017, added 2026-12-13):** for every mechanism the build touches (subjects, storage, message format, transport, tick steps, scaling, recovery), the reviewer looks it up in the MassDrift transcripts (`mini_mmo/research/massdrift_transcripts/`, primary; the Grok bible is secondary) and writes one line: matches MassDrift / differs (with the transcript quote) / MassDrift silent. A "differs" passes only if a register row records the owner choosing differently; a `[OURS - gap-fill]` label is not enough where MassDrift shows a method. Our own design brief or register wording is not a MassDrift source.
4. A FAIL is fixed, or brought to the owner, before the commit. The report is committed with the build.
