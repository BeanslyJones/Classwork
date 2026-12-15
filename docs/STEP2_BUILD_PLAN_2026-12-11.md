# Step 2 build plan (2026-12-11): settings and data foundation, in smaller builds

**This is a plan for the owner to approve, not a decision.** Source: `BUILD_ORDER_2026-12-11.md` step 2 (items 1-6), `SETTINGS_INVENTORY_2026-12-11.md` (522 rows, plus its "Duplicated numbers and conflicts" list), `TODO_MASSDRIFT_COMPLIANCE.md` section 13, `HANDOFF_2026-12-11.md` (step 2 is to be split into smaller builds; the owner decided 2026-12-11 not to build until the plan is tested, so nothing here starts until the owner says go).
Anything not from MassDrift is labelled [OURS - gap-fill].

## Rules for every sub-build
- Each is one build, with a CHANGELOG entry, behind a setting where it changes behaviour. **The old path stays until sign-off at step 12.** Nothing is deleted.
- No work is added to the conductor, coordinator or workers (CR-1 to CR-3). This step only moves numbers out of code into data and settings. It adds no new simulation work.
- Before each commit: `node tools/check-doc-index.js`, a decisions-register entry for any new owner decision, and a Haiku compliance review (`docs/COMPLIANCE_CHECK.md`, report in `docs/compliance/BUILD_<n>.md`).
- Claude runs only short tests (under 5 minutes). Anything longer is run by the owner (`test.ownerApprovalOverMin`).
- A build that changes the save fingerprint needs a fresh data folder and says so in `READ_FIRST_MASTER.txt`.
- Models: Sonnet implements, Haiku searches, reads and does the compliance review, Opus only for the registry interface design. Subagents never push; the main session commits and pushes.

## The sub-builds, in order
Order is by risk: first make the numbers consistent, then add the place to keep them, then move them, and change the simulation's data structure last.

### Build 68 (2A): one value, one source
Fix the inventory's "Same concept, different values" list (about 20 items) without changing behaviour. Where two copies disagree, the server's value wins and the client reads it. Examples: the tick clamp (50-400 vs 10-1000), heartbeat stale (3000 vs 3500), weather lead (1 vs 2), the battle-to-weather ratio (4 copies of 3), the phase or ack timeout (four values), seat limit (3 sources), the lock ring offset (value 8.5, comment says 7), and the orbital window 1200/1200 s (seven copies; the server sends it, SRT-102).
- **Done when:** each concept has one source in code; existing tests pass; a list in the CHANGELOG shows which copy won.
- **Owner picks** (behaviour could change): the reduced and dormant tier timing (`sim.js:1346` vs its tooltip), and the canonical values where the copies differ by more than a rounding.

### Build 69 (2B): the settings registry and the new-numbers check
- **Registry [OURS - gap-fill]:** one place to get a setting by name, with a default, a scope (live, restart, or new world) and a version. Writing a setting is admin-only (build 67 lock). Names are dot.case, matching the inventory (for example `tick.ms`, `orbital.window.openMinutes`, `drop.timerSeconds`).
- **Backend:** the build order says JetStream key-value, but JetStream is switched on at step 3.1. **Proposal:** build the registry behind a get/set interface with a file backend now, and swap in JetStream key-value at step 3, as the build order already plans for the bus (SR Part E). Owner to approve.
- **The check (item 4):** a test that fails when a changed server or sim file adds a numeric literal outside the registry and data packs, using the inventory's exclusion rules. It starts with a saved baseline of today's literals, so it fails only on new ones, and the baseline shrinks as later builds move numbers out.
- **Done when:** a few settings (tick length, seat limit, window length, drop timer) read through the registry; the check runs in the normal test suite; changing a live setting works in a short test.

### Build 70 (2C): weather rates as settings
Area 5 of the inventory: planet step (`PLANET_MS`, 5000), middle (`WX_REGION_MS`), local (`WX_LOCAL_MS`), `COOLDOWN_MS`, view frame expiry, blend window, publish rate and size. `weather.stepMs` is independent of `tick.ms`. Rates are adjustable at runtime. `weather.model` is a choice with default `bandlab`; blob sky, Storm Lab and geo weather stay selectable and **nothing is deleted** (BO 2.6).
- **Done when:** every rate in the inventory's rate list is read from the registry; changing one at runtime changes the weather clock without a restart (short test).

### Build 71 (2D): weather smoothing on the client
Interpolate every weather layer from the previous and current frame, blended by server timestamps so every player sees the same moment (TODO s13). Covers local and middle weather now. Live planetary weather on the globe is new work and stays in BO step 6. Adaptive rates (faster near storms) are optional and come later.
- **Done when:** a recorded weather sequence plays without visible jumps at the local and middle rates; no server change. The owner checks it by eye.

### Build 72 (2E): numbers out of `sim.js`
Move the 68 tunables (`sim.js` lines 36-104), then the `CLASSES` table (about 200 numbers), into data libraries: a weapon library and a ship library. `sim.js` reads them. This is data only; the simulation does the same work. Settle the duplicated tunables between `02-combat`, `05-extraction` and `01-juggle` (for example `momentumDrain` 0.0275 / 0.055 / 0.065): one canonical set, and the other prototypes either read it or are retired later at step 12.
- **Done when:** behaviour is unchanged (existing combat tests pass; a fixed-seed run gives the same result before and after); the new-numbers check baseline drops by the moved rows.
- **Risk:** this changes the save fingerprint; fresh data folder.
- **Owner picks:** the canonical set for the duplicated tunables.

### Build 73 (2F): id-keyed ship store, open-roster caps
Replace array indices with a ship store keyed by id (add, remove, move-slot). Seats and fixed team counts (`new Array(8)`, `seat & 1`, "exactly 2 workers") become open-roster caps from the registry (WO 13). This is the most invasive build, and the one step 3's slot move depends on, so it goes last and gets the longest test.
- **Done when:** the existing tests pass, a fixed-seed run matches, and a worker count other than 2 restores in a short test. Longer soak runs are for the owner.

## What I need from the owner
1. **Approve the order** above (68 to 73), or change it.
2. **Registry backend:** file backend now, JetStream key-value at step 3?
3. **Build 68:** which value wins where the copies differ by more than rounding. I'll list each with its candidates in the build's notes before changing it.
4. **Build 72:** the canonical set for the duplicated tunables.
5. **Go:** nothing starts until the owner says so (PRC-012). After each build I stop and ask before the next.

Rough effort, from the build order: steps 1 and 2 together are about 3-4 sessions; step 1 is already done.
