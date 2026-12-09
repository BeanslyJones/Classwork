# Overcoming Fan-Out in a 16,000-Player MMO — Massdrift Summary & Timestamps

- **Channel:** Massdrift
- **Video URL:** http://www.youtube.com/watch?v=nhud3vYKK3g
- **Published:** December 2, 2026
- **Duration:** 16:00

---

## Executive Summary

To support 16,000 concurrent players in a single seamless space battle without relying solely on aggressive area-of-interest culling, Massdrift reduces worst-case network egress by up to **64%** (from **225 Gbps** down to **82 Gbps**). It achieves this by shifting relative 3D coordinates into a 21-bit-per-axis distance-scaled grid, packing entity metadata and presence flags into bitfields, omitting duplicate entity IDs through ordered array interleaving, and trading horizontally scalable server CPU cycles for network bandwidth.

---

## Chapter Timestamps

| Timestamp | Chapter Title |
| :--- | :--- |
| `00:00` | Bandwidth is the Enemy |
| `00:37` | $N^2$ Fan-Out Explained |
| `01:55` | How Big is a 64-Bit World? |
| `03:13` | Distance-Based Coordinate Compression |
| `04:40` | Angular Precision at Distance |
| `07:16` | Bit-Packing Entity States |
| `09:50` | Interleaving Optional Data |
| `12:05` | The Results: 225 Gbps Down to 82 Gbps |
| `14:14` | The Trade-Off: Server CPU vs. Network Bandwidth |
| `15:43` | Upcoming Alpha |

---

## Detailed Breakdown by Section

### 1. Bandwidth & The $N^2$ Fan-Out Problem (`[00:00:01]` – `[00:01:49]`)
* **The Baseline Bottleneck (`[00:00:01]`):** Transmitting unoptimized state updates for 16,000 players in a single battle requires over **225 Gbps**—roughly **11.3 GB** per server tick across more than a quarter-billion observer-target pairs (`[00:01:19]`).
* **Scaling Quadratic Growth (`[00:00:35]`):** Doubling player count quadruples update volume ($N^2$ growth: 2 players = 4 updates, 4 players = 16 updates, 8 players = 64 updates).
* **Designing for the Worst-Case "Furball" (`[00:01:29]`):** While area-of-interest culling reduces traffic during normal play, large-scale MMO fights often pull every player into one location. The networking layer is engineered to survive all 16,000 players fighting in the same place simultaneously (`[00:01:43]`).

### 2. 64-Bit World & Distance-Based Coordinate Compression (`[00:01:56]` – `[00:07:10]`)
* **Universe Scale (`[00:01:56]`):** The simulation runs on a 64-bit coordinate grid where each unit equals **12.5 cm** (1/8 meter), spanning **244 light-years** across (122 light-years in every direction from center, encompassing roughly 40,000 star systems around Sol) and requiring jump gates/FTL travel (`[00:02:20]`).
* **21-Bit Relative Coordinate Shifting (`[00:03:09]`):** Instead of sending 192 bits (three 64-bit integers) per ship, coordinates are computed relative to the observing player and shifted into **21 bits per axis**. All three axes pack into a single 64-bit word (cutting a 12-byte position payload down to 4 bytes) (`[00:04:27]`).
* **Sub-Pixel Angular Precision (`[00:04:40]`):**
  * **Within 131 km:** Ships render at the base **12.5 cm** precision (imperceptible on 500 m ships) (`[00:05:09]`).
  * **131 km – 2,000+ km:** Grid steps up progressively (25 cm beyond 131 km, 50 cm beyond that, 4 m beyond 2,000 km) (`[00:05:18]`, `[00:06:20]`).
  * **Extreme Ranges:** At nearly a light-year away (15.4 million AU), grid snapping reaches 14.7 AU (`[00:05:31]`).
  * **Visual Stability (`[00:06:05]`):** Because angular error stays around `0.00001°`, grid transitions remain sub-pixel on a 4K display, preventing visible ship teleportation or jitter (`[00:06:40]`).

### 3. Bit-Packing & Ordered Array Interleaving (`[00:07:16]` – `[00:12:01]`)
* **Entity Header Layout (`[00:07:27]`):**
  * **20-bit Entity ID:** Supports over 1 million active entities (ships, torpedoes, asteroids, planets, stations, NPCs).
  * **Precision Scale Level (`[00:07:53]`):** Indicates which bit-shift tier applies to the coordinate; a scale value of `0` signals that no position payload follows (e.g., when a ship is docked inside a station) (`[00:08:10]`).
  * **Status Flags & Booleans (`[00:08:29]`):** Packs player states (locking target, warping, thrusting, drifting, dead), reserved future bits, and presence flags indicating whether optional state, VFX, or precise rotation payloads are included (`[00:08:44]`).
* **64-Bit Coordinate + Rotation Flag Word (`[00:09:53]`):** Combines the three 21-bit X, Y, Z offsets alongside a rotation presence flag (`has_rotation`), since rotation is never sent without a position (`[00:10:16]`).
* **Eliminating Duplicate Entity IDs (`[00:09:14]`):** Entities are serialized in ascending integer ID order. Optional arrays (positions, entity states, VFX, smallest-three quaternion rotations) are appended sequentially without repeating the 20-bit entity ID (`[00:10:26]`). The client reconstructs each entity by matching header presence flags against the ordered streams (`[00:11:09]`).

### 4. Bandwidth Results & The Server CPU Trade-Off (`[00:12:05]` – `[00:15:53]`)
* **Packet Size & Egress Savings (`[00:12:05]`):**
  * **Naive Packet Size:** 28–44 bytes per entity (ID, position, optional rotation).
  * **Optimized Packet Size:** 12–16 bytes per entity (57%–64% reduction) using coordinate bit-shifting and smallest-three quaternion packing (`[00:12:37]`).
  * **Total Network Egress:** Drops from **225 Gbps** to **82 Gbps** at 16,000 players (`[00:13:04]`).
* **Trading CPU for Bandwidth (`[00:14:14]`):** Because coordinates are relative to each observer rather than globally shared, the server must compute individualized offsets across all 16,000 players every tick (over a quarter-billion pair calculations per tick) (`[00:14:47]`). Moving compute onto horizontally scalable server CPUs proves far cheaper and more viable than exceeding datacenter network egress limits (`[00:15:02]`).
