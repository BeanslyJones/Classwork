# Index part 8 (owner decisions and document metadata)

### docs/BACKLOG_SWEEP_MERGED_2026-12-10.md
- Date: 2026-12-10
- Kind: review/report
- Summary: Merged backlog sweep of five reviewer tables, listing dropped items, genuinely missing to-do items, and conflicts for the owner to settle; "DONE" claims are unchecked against code.
- Authority for: none (a sweep of other docs; it is a to-do input, not a source of truth)
- Status hint: current (dated 2026-12-10); it replaces the first-pass BACKLOG_SWEEP_2026-12-10.md. Several conflicts are marked resolved in-line.
- Decisions:
  - Early-warning levels and drain re-approved by the owner 2026-12-10 (WO 13c): planned with spares (line 16, date 2026-12-10).
  - Money exists and is tracked from the start; trading happens off-map (WO 13b), resolving the orbit-servicing-credits conflict (line 76, resolved).
  - Every owner can zoom in and see their own ship's modules and damage; to verify in code (line 77, resolved WO 13c).
  - AI modules can man stations, run as an AI service (line 78, resolved WO 13c).
  - Conductor reassigns shards: yes; collision on hold pending fighters vs dropship test (line 82, answered questions).
  - Never delete the owner's old database (memory rule) (line 36).
  - Save changes need a migration plan, never a silent reset (line 37; listed as a missing requirement).
  - Small 5-10 pilot shards superseded by copying MassDrift's shard size (WO 13) (line 19; recorded as superseded in the doc).
  - Two-phase prepare/commit, separate map keeper, etc. dropped as drift removed by Stage 8 (line 15; doc's own classification).
  - Fleet doctrine radiation wheel superseded by planetary plan (own 100%, neighbours -33%, opposite -66%); "owner to confirm" (line 21). Not yet an approved decision.
- Open proposals: Radiation wheel numbers, doctrine vs planetary plan (line 81, owner to settle); cloning stations hull class (line 79, owner question); component-driven rates build 13 vs 15 (line 80, owner question).

### docs/LATER_NOTES_2026-11-29.md
- Date: 2026-11-29
- Kind: notes
- Summary: Parked notes for after build 8 covering new GUI and orbital menu previews, weather interpolation, and decided servicing rules, with a build-10 status update.
- Authority for: surface and orbit servicing rules (repair, recharge, credits) as written in this note; integration notes for the two UI previews.
- Status hint: partly superseded; the "Update (build 10)" section says both UIs are now in the game, and still-to-connect items are listed there.
- Decisions:
  - Owner asked on 2026-11-29 to write these notes down and finish the current build first (line 3, date 2026-11-29).
  - Demo numbers in previews differ from the game; real values are Rook hold 60, dropship 240, station 1000 (line 10, decided 2026-11-29).
  - On the surface, repair needs only materials (matching crystals from dropship inventory); recharge needs energy from dropship batteries; no credits on the surface (line 20, decided, build in garage phase).
  - In orbit, servicing is better and credits can speed it up (line 21, decided, build in garage phase).
  - Weather interpolation is a client renderer change only; it must not change simulation weather samples or anything saved (line 17; the note says "Do this", not explicitly tagged as owner-approved).
- Open proposals: none explicit beyond the still-to-connect list in the build 10 update (line 25).

### docs/MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md
- Date: 2026-12-09
- Kind: review/report
- Summary: Compares the MassDrift "bible" (a secondary Grok write-up) with the primary transcript reference and with our build 66 and roadmap, listing new unverified claims and roadmap changes.
- Authority for: the classification of MassDrift-bible claims as verified, conflicting, or unverified against the transcript reference (the transcripts are primary per this doc).
- Status hint: current (dated 2026-12-09); it is an analysis and not an owner decision record.
- Decisions:
  - Shard size: "Small cells (5-10 pilots); count and size are settings" marked "Different (owner approved)" (line 40).
  - Persistence and ledger: "Owner sign-off first" before the ledger design proceeds (line 50; an owner gate, not a decision).
  - Drop `gravity` placement as drift (line 41, recommended action).
- Open proposals: Ledger candidate Postgres with periodic flush, pending owner sign-off (lines 68, 83); do not adopt `mod 72` shard rule (line 78, recommended); tick length 75 ms vs 400 ms to be justified in step 3 brief (line 76, recommended).
