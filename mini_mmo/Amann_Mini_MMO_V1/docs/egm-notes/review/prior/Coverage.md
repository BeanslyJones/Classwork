> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Access snapshot

- 180 release-level source records; 100 retrieved as standalone text, configuration or telemetry, remainder metadata only.
- 154 Claude manifest entries; 107 entries match independently obtained content by SHA-256, covering 85 distinct hashes. A matching blob can also verify the content identity reported for a duplicate build or historical path. This does not verify the ZIP container or its provenance.
- 47 entries have the exporter's description and digest only. These include the Claude artifact exports and bus map. The member manifest includes reference listings and derived/transcribed documents.
- 8 browser histories were parsed. Raw archived data and reported suite results predate this review. Live R15 hardware and four-human verification remain outstanding.
- Three historical code files were opened at Git revision 074449a: prototypes/02-combat/server.js, prototypes/02-combat/sim.js and prototypes/shared/bus.js. The source trace in R15-interface-map.md includes revision-pinned links.
- Original R15 and four same-size R15-named archives require byte comparison. No outer ZIP hashes were inferred. Use Source-access-manifest.csv's link column for the specific source artifact and Claude-export-crosswalk.csv's original_location for archive members.
