# M4 — Add binary location records

The versioned little-endian codec uses 17 bytes per ship or 25 with velocity, plus a five-byte packet header. Sender tables map string IDs to numbers.

## Verification

Node v24.24.0, from M4. No skips, flakes or retries.

| Command | Result |
| --- | --- |
| `node --check codec.js` | Exit 0, no diagnostics |
| `node ../repo/mini_mmo/Amann_Mini_MMO_V1/tools/check-new-numbers.js --list "$PWD/codec.js"` | 0 qualifying literals |
| `node --test codec.test.js` run 1 | 6 passed, 0 failed, 0 skipped |
| `node --test codec.test.js` run 2 | 6 passed, 0 failed, 0 skipped |
| `node --test codec.test.js` run 3 | 6 passed, 0 failed, 0 skipped |
| `node -` negative control, increment the first byte of a valid one-ship buffer and unpack | Rejected with `Unsupported location version: 2` |

The empty packet is 5 bytes. A single record adds 17 bytes without velocity or 25 bytes with both components, including zero velocity. The 10,000-ship round trip used 210,005 bytes with half the records carrying velocity, matching Math.fround for each component. The mapping travels separately. No benchmark under ARC-101. Section V and integrated testing remain pending on the eventual job branch.

## MassDrift evidence

Sources under mini_mmo/research/massdrift_transcripts.

- Numeric IDs match the use of integer entities in Pasted text(20261123-000655).txt, line 3, “we add those two entity ids together and it is odd”. That passage concerns visibility, and does not establish a wire width.
- The supplied primary transcripts are silent on the exact internal location record, byte order and velocity flag. Secondary FANOUT_VIDEO_SUMMARY.md lines 51–60 describes ordered entity IDs and presence flags for client frames. The internal M4 format follows the explicit job specification under ARC-099 and ARC-101. M6 covers the distinct client format.
- The primary transcripts are silent on the string mapping protocol. M4 calls for per-sender string mapping because the game uses string IDs.

## M5 handoff

[OURS - gap-fill] Use version 1. Numeric callers use packLoc(items) and unpackLoc(bytes) directly with unsigned id. A reader accepts Buffer or Uint8Array views with offsets. Unknown flags, malformed lengths, incomplete velocities, invalid IDs and non-finite floats are rejected. Slot ownership is absent from these bytes and must come from the corresponding state or a separate lookup.

[OURS - gap-fill] With string IDs, create one idTable() per sender session. Call packLoc(items, senderTable), then include senderTable.drain() rows of {number,id} in state. Numbers start at zero. On receipt use readerTable.apply(rows) before unpackLoc(bytes, readerTable). Applying a repeated mapping is safe. Conflicts fail before applying any row. Methods numberOf(id) and idOf(number) map individual keys. A receiver missing a mapping gets an explicit error. The table's entries() provides a snapshot for resynchronization. M5 must address loss, late joins, sender restarts and cross-subject ordering before relying on these deltas.
