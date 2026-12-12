# Where our design differs from MassDrift (audit, 2026-12-12)

Asked by the owner after ARC-098 (streams in memory): "What else did we deviate from?" Checked against the MassDrift transcripts (`mini_mmo/research/massdrift_transcripts/`, the primary source) and the Grok game bible (secondary; transcripts win), compared with the spine code (`prototypes/spine/`) and the register. Owner rule PRC-017: where MassDrift shows a method, use it.

## A. Accidental: we drifted, MassDrift's way should win (PRC-017)

| # | MassDrift | Ours now | Why it matters | Proposed fix and when |
| :--- | :--- | :--- | :--- | :--- |
| A1 | Streams kept in memory | file storage | speed | **Fixed in the plan** (ARC-098, build 83 item A8) |
| A2 | Workers publish **per shard and per kind**: `loc.shard.N` (positions), `state.shard.N` (hit points, activations, power, modules), `salvo.shard.N` (torpedo salvos) | one slice per worker, `combat.slice.<worker>`, with everything in it | a reader that needs only positions (visibility, collision, gateways) gets everything; after a crash move, subjects follow the shard, not the worker | split the slice into `loc`, `state` and `salvo` subjects per shard; readers subscribe to only what they need. Step 5 (the real worker), with the harness updated first |
| A3 | Binary messages: per-viewer packets, fixed-width fields, about 12 to 16 bytes per visible ship, ids never repeated | JSON everywhere: the bus uses a JSON codec (`spine/bus.js`) and gateway frames are whole-state JSON | JSON is several times bigger and slower; MassDrift's bandwidth math (81.92 vs 225 Gbps worst case) is the reason they pack | binary packing for the hot paths (slices and client frames); the envelope stays JSON for slow service messages. Step 9 (packed frames are already listed there); slices with A2 |
| A4 | Gateways use **QUIC** (UDP) to clients | WebSocket planned; only an in-memory test link exists | UDP avoids one lost packet holding up later ones | build the client link on QUIC (or WebTransport in the browser, which runs on QUIC). Step 9; the gateway's transport interface already allows it |
| A5 | Validated inputs go to the owning worker on `validated.input.shard.N` (core NATS); flight intents kept in Valkey "for now" | validated inputs written to a JetStream key-value store `<slot>.<ship>` and a one-offs stream per slot | close in purpose (the store plays Valkey's part), but our subjects are per slot, MassDrift's per shard | keep the store (it is what a takeover reads), but name and subscribe per shard as MassDrift does; decide with A2 at step 5 |

## B. Deliberate: the owner chose differently (keep unless the owner changes it)

| # | MassDrift | Ours | Decision |
| :--- | :--- | :--- | :--- |
| B1 | 400 ms tick (2.5 a second) | 75 ms (13.3 a second) | owner's game speed; 5.3 times the message rate, measured at steps 4 and 10 |
| B2 | 72 shards, by `shipID mod 72` | 4,096 slots by `hash(playerId)`, grouped into 72 shards | X-02 (owner approved): a player's ships stay together, slots can move one at a time |
| B3 | No money, contracts, crew, garage | helper services, hot log, journal, change packets | our game needs them; built in MassDrift's style (queues in front, change packets to workers) |
| B4 | Kubernetes runs and restarts pods | our coordinator places and starts copies; Windows launchers | until hosting is chosen; the coordinator's job matches what MassDrift's coordinator plus Kubernetes do |
| B5 | Collision pods: no shards, whole tick | gated partitions with leases | ours, filling a gap MassDrift does not show (how pods split work) |

## C. Already put back to MassDrift's way this week

- Hits applied by the hit ship's own worker, no hit messages (PRC-017).
- The worker tracks cooldowns, ammo, heat, activations, power (CMB-106).
- Validators share one durable pull consumer (ARC-081); one-off commands go the same path (ARC-094).
- Crash: the world slows, it does not rewind (ARC-076).
- Collision and visibility ack every tick and the conductor waits for them (D1, build 83 part B).
- CPU pinning (ARC-096).

## D. MassDrift shows it, we have not built it yet (no deviation, just later)

- Visibility pods: line of sight with the parity rule (odd id sum: the smaller id's side resolves; even: the larger), per-player bitmaps returned to workers (X-03). Step 9.
- Collision pods: swept collisions one tick ahead, the owner sends both impulses, each pair once. Step 11 (collision on).
- Precision ladder: positions as 21-bit offsets from the viewer, coarser with distance. Step 9 with A3.
- Torpedo salvos owned by one worker; point defence decided by the defender's worker. Step 11 (artillery, missiles).
- Shards return home after 150 ticks and one minute up (already matched in settings).

## E. Owner decisions needed

1. Approve A2 to A5 as the MassDrift way (PRC-017 already says so; they are recorded here because each is a large change with a cost).
2. Confirm B1 (75 ms tick) stays, knowing it is 5.3 times MassDrift's message rate.
