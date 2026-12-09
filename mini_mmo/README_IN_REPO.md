# Mini MMO build tree in git

- `Amann_Mini_MMO_V1/`: the full Mini MMO build 66 tree (same as `Amann_Mini_MMO_V1_Master_66.zip`), including the bundled `node_modules` and `nats-server.exe` so it runs as shipped. Start with `READ_FIRST_MASTER.txt`.
- `checks/`: the short in-process check scripts for builds 64-66. Run from this folder: `node checks/m66check.cjs Amann_Mini_MMO_V1 <baseline-tree>`. The baseline trees (`pre-m1` etc.) were not committed; use an earlier build's zip as the baseline.
- `research/massdrift_transcripts/`: transcripts of the MassDrift videos used for the design.

Design and plans: `docs/HANDOFF_2026-12-09.md`, `docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md`.
