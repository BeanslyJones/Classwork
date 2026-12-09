AMANN ASSAULT — CIRCULAR DROP COMMAND MENU PREVIEW (2026-11-28)

This clean test build already includes the menu source; do not install the patch here. Extract to a NEW folder, run npm install, then START_CIRCULAR_EXTRACTION_TEST.bat.

For the separate patch against your existing installation:
1. Stop the game gateway/conductor/workers and old broker. Do not delete any save, WAL, or History file.
2. Extract this ZIP INTO your existing Circular-Components-Manifest folder so it contains an Amann_Circular_Drop_Menu_Patch subfolder.
3. Open that subfolder and double-click INSTALL_MENU_PATCH.bat. It verifies the original source checksums, saves the originals under .menu-patch-backups and appends the updated design notes. If a source file differs it stops before changing anything. It is safe to run again if already installed.
4. Start the existing START_CIRCULAR_EXTRACTION_TEST.bat in the game folder. As before, the launcher starts an isolated new test session. Keep old saves with their matching builds.
5. Go to Descent, join both pilots in different browser profiles, then ready both. The original combat interface remains. After your ships have extracted and none of your owned ships remain alive on the surface, use Orbital command. Manifest unload/sell, Market list/buy and Hangar install use the existing authoritative test commands. Return to battle view is always available. For the original lobby and combat presentation, open http://127.0.0.1:8082/?classic=1 before joining.

No changes to conductor, simulation workers, renderer, NATS subjects, game databases or History. The new UI is a functional integration preview, not the final high-fidelity renders. The rust planet/weather movement is a decorative preview, not live weather. Contracts, fleets, ship editing, storage upgrades, faction features and MMO are not yet connected. Current client-side display filtering is not a new security boundary. See docs/COMMAND_MENU_DESIGN_2026-11-28.md after installation. No fake successful transactions.

TESTS: 21 existing regression tests + 5 new model tests passed on Linux Node 22.16. Offline Chromium DOM fixtures passed. Browser localhost policy blocked live browser/NATS test, and Windows/GPU performance is unverified. Run node --test prototypes/02-combat/command-menu.test.js to repeat the model tests. See TEST_RESULTS.txt.

If installation stops because your existing source differs, use the separate clean test build (if supplied) or ask for a merge against your exact current source. Do not force overwrite. Rollback: stop services; backup folder contains exact original files and rollback.json listing added files. Restore originals only if no later edits need preserving; remove added menu files only after checking their hashes against rollback.json. Never delete game data.
