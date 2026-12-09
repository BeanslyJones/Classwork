AMANN ASSAULT - CIRCULAR EXTRACTION TEST
November 27, 2026

Extract the whole Classwork folder. Keep its files together.
Requires Node.js (tested on 24.22.3). Run npm install once inside Classwork.
Double-click START_CIRCULAR_EXTRACTION_TEST.bat.
Open http://127.0.0.1:8082. Multiple pilots need separate browser profiles.
Join everyone before final Ready. Choose teams and unloading schedule.

Each pilot has a dropship and three Rooks. Mine with Rooks; steer back within
85 units of your own dropship and click Dock. Click Ascend on the dropship.
Ascent is a vulnerable 12-simulation-second test transition, not final visuals.
Cargo enters orbit only on confirmed arrival. Surface ships keep playing.
Use Unload to storage or Sell aboard cargo. Full storage leaves overflow aboard.
You can sell stored minerals and unload again. Extracted ships cannot reenter.
The window is open 20 simulation minutes, then closed 20. Pause freezes time.

85 circular tests passed with real NATS on Linux, plus original simulation,
server and lobby checks. Windows execution/browser/GPU visuals remain unverified.

This is a test economy, with own-carrier docking only. Cross-player contract
pickup, buying/building, repeat-round lobby and final altitude flight are pending.
The original renderer/two combat workers remain; cargo has its separate worker.

Close conductor, gateway and broker windows after testing.
Each launcher run starts a separate test data folder under .local. Keep records
for diagnostics; do not delete stores to bypass recovery. Do not mix checkpoint
files with another source/runtime build.

See docs/HANDOFF.md, docs/CIRCULAR_EXTRACTION_CONTRACT.md and
 docs/egm-notes/extraction-integration/REPORT.md.
