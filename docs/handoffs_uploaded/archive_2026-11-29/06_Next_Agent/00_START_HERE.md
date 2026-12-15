> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — master handoff, 2026-11-29

## Next agent: do not build a new game
The mission is to restore the performance of the existing Mini MMO without sacrificing persistence, recovery, provenance, full playback or attempted-input audit. Read `06_Next_Agent/Implementation_Plan.md` and `06_Next_Agent/Playback_Decision_History.md` FIRST. The original R15 GPU renderer, NATS BUS, two active simulation workers and APPLY/CALCULATE barriers are preservation constraints. Modularity is the owner's highest architectural priority. AI off by default in MMO. Update CHANGELOG.md and DECISIONS.md for each change, keep quick tests under 2 min.

## What to open
- `01_Builds/Amann_Mini_MMO_V1.zip` + `Amann_Mini_MMO_V1_Performance_Hotfix.zip` (apply hotfix to a test copy; preserve originals). The actual Windows installation is D:\Downloads\Amann_Mini_MMO_V1\Amann_Mini_MMO_V1. Persistent data under `.local/mini-mmo-v1`. Launcher START_MINI_MMO.bat, HTTP 8083, NATS 4423, namespace amann.mini.mmo.v1. Owner uses same browser profile/URL; do not clear local storage.
- `02_Reference_Documents/Build_Docs/docs/MASTER_GAME_BIBLE_R13.md` plus build docs, EGM notes, embedded historical Game/Architecture Bible, all available design/addenda/changes. Latest owner decisions supersede earlier proposals, but only for the affected scope. Preserve historical records, not contradictions in operative tests.
- `02_Reference_Documents/Amann_Assault_EGM_Review_2026-11-26.md`, November 25 owner review, latest master interview/owner review/integration plan, History addendum and Orbital Persistence review. `06_Next_Agent/EGM_2026-11-29.md` is a synthesized manual review, not independent agent execution.
- `03_Performance/` raw pre-MMO and two post-MMO logs, calculated stats. `04_History_Evidence/` archived compact session (NOT full-fidelity; historical) and pasted history.cjs PowerShell transcript. `05_UI_References/` design references and previews (not runtime proof).
- `01_Builds/` earlier menu, component and extraction builds; never migrate or replace active saves blindly.

## Latest owner playtest
Extract/unload/sell works; successful redeployment/extraction three times after stale lock removal and hotfix. Server remains rough, load screen down; coordinator.sqlite reported 2.4 GB. Earlier runtime stale lock `conductor.lock`: no game Node processes remained; removing ONLY stale lock and restarting restored entry. Do not delete databases or WAL/SHM. No new migration yet verified. Old coordinator data is not included; owner must provide a consistent stopped copy including companion DBs and any WAL/SHM (protect browser tokens and credentials).

## Immediate priorities
Restore telemetry, establish matched baselines, losslessly benchmark and store proposals, verified non-destructive migration, reduce synchronous I/O with intact commit/recovery semantics, worker-local history experiment, crash/zero-player/concurrent settlement certification, safe supervisor. No new gameplay, launch FX or dynamic worker activation until stability. Do not assume compressing only proposals fixes multiple synchronous journal commits. Read evidence, not just this summary.

## Scope and missing materials
This is a comprehensive available-evidence package, not an exhaustive account export. Older 2026-11-28 Master Handoff ZIP, standalone R15 Original/Integrated and Task012 archives, standalone older Bible variants, some Nov 27 logs and history phase-1 ZIP were listed but raw-byte access was not available or not reverified. Much historical documentation is embedded in current build and EGM owner review. Exact live 2.4 GB DB, old 3.6 GB original and verified gzip, and complete verbatim Nov 28 chat are not included. Playback conversation is a reconstructed decision digest from retrieved context and original addendum, not fabricated transcript. Source ZIPs are not modified. No game implementation or new runtime test performed in preparing this handoff. See manifest for actual packaged bytes.
