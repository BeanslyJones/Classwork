> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# EGM review resolution: next phase spec (feature_spec mode)

Target: `docs/NEXT_PHASE_REVIEW_TARGET_2026-11-29.md` (revision 2). Stages 5 (two passes), 6 and 7 are complete; Stage 8 not yet run.
Classes: PROPOSE FIX (applied), CONTEST, ESCALATE (owner decision, recorded in Section 12 with a default), DECLINE.

| Finding | Class | Resolution in revision 2 |
|---|---|---|
| Replay log not built (S5 M1, S7 B4) | PROPOSE FIX | F18; replay gate G5 conditional on the log; log is a separate work item |
| Open roster (a) has hidden costs, "no checkpoint change" false (S5 M2, C2, S7 B2) | PROPOSE FIX | 7.2 corrected; F4 to F6, F19; full-pool tick gate G2; 128 cap and economy clone noted |
| Miner class is more than a hull (S5 M3, C3) | PROPOSE FIX | 7.6 item 3 role-capability table, manifest bump, stated code changes; F5, F14 |
| Launch inconsistent with code, launch is economic (S5 M4, C5, S7 M5/M6) | PROPOSE FIX | 7.6 item 1: economic, reuse release queue, validation change noted |
| Transfer as pilot command spends economic limit (C1) | PROPOSE FIX | 7.6 item 4: state-derived effect |
| Stranded miner at ascent (C4) | PROPOSE FIX / ESCALATE | 7.6 item 5 proposed rule; Q8 |
| Weather under-specified, non-deterministic (S5 M5, S7 B4) | PROPOSE FIX | 7.4: ship multipliers only, pure function sampling, schedule last; F12, F13; attribution to owner not transcripts |
| Gas vs radiation, radiation has no ship type (S6 4, S7 N3) | ESCALATE | Q6, default existing gas effects |
| Slot reuse collides with loss receipts (S7 B3) | PROPOSE FIX | 7.3 slot generation uid; R2 |
| Garage "applied by the worker" vs pattern, coupled debit and repair (S7 M1) | PROPOSE FIX | 7.3 service-owed marker with ack; R1 |
| Missing Alternatives, Risks, Problem, Goals/Non-Goals (S7 B1, structural 1 to 3) | PROPOSE FIX | Sections 3, 7 (per-proposal alternatives), 8, 11 |
| MassDrift, build numbers, glossary, lifecycle undefined (S6 1 to 3, structural 5/6, style) | PROPOSE FIX | Sections 2, 4, F20; transcripts location stated |
| 40.6 ms vs 12.4 tps mis-stated, mis-cited baseline (S7 M3, style 2) | PROPOSE FIX | F20 labelled owner-reported, measures different things; baseline build 3 stated; re-pin Q11 |
| Gates not measurable (S7 M7) | PROPOSE FIX | Section 9 with workload, pass condition; crash matrix in Section 10 |
| Checkpoint BUILD / manifest invalidation (S7 M4) | PROPOSE FIX | F21, R5, "new worlds only" |
| Bots: lobby, identity, state read path, seats (S7 M5, S5 N5) | PROPOSE FIX | 7.1; Q5 default yes |
| "Conductor as fast as possible" not honoured (S7 M2) | PROPOSE FIX | Section 4 names the deviation; C4 and G3 budget |
| Lobby wording, "no auto replacement" citation, dropship hold 240 (S5 N2, N3, structural 9) | PROPOSE FIX | F2, F8, F15 |
| Facts table basis, ids, risks mixed in (structural 8, style 1/4/5) | PROPOSE FIX | Section 5 Id and Basis columns, claims narrowed |
| Open questions, tests, gates as unstructured blocks (structural 10, style 11/12) | PROPOSE FIX | Sections 9, 10, 12 as tables and grouped lists with defaults |
| Referenced files list inconsistent, `docs/MINI_MMO_V1_2026-11-29.md` not in repo (structural 7) | PROPOSE FIX | Referenced files rewritten; the missing doc is named as game-folder only |
| Title, heading numbering, metadata (structural 11, 12, 16) | PROPOSE FIX | Short title, subtitle, status block, consistent numbering |
| Menu surface-state projection, `windowOpen` constants (S5 N4) | PROPOSE FIX | F11, 7.5 |
| "Costs cheap" ambiguity (S6 13, S7 N1) | PROPOSE FIX / ESCALATE | C3 defines it as in-game price; number Q1 |
| Heading template per proposal (structural 17) | CONTEST | Summary, protocol, alternatives, open are used where they apply; 7.4 and 7.5 are short by design |
| Line numbers brittle (structural 8) | DECLINE | Kept: owner and reviewers use them to find code, and each is tied to build 7 |
| Mid-world admission mechanism for the lobby (S6 6) | ESCALATE | Q4 |
