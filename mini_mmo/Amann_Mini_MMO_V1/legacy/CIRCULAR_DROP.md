# Circular Drop playtest 01

Extract the archive and run START_CIRCULAR_DROP.bat on Windows with Node 22. If the browser opens before the host is ready, refresh. Other devices on the same LAN open the host address printed on port 8080. Join on each device, choose Blue or Red and then ready up. One pilot can launch for a control test. Capacity defaults to eight R15 controllers with four available for each team. The actual roster sets the number of landing positions.

The final ready locks the roster. Once all admitted clients connect to combat, the lobby publishes one restart with the ordered seats. The R15 simulation places one existing fighter test asset per pilot at equal angles on the ring in the same simulation reset. The original browser combat screen supplies flying and rendering. This first test starts at touchdown. Dropships, physical unloading, Rooks, mining, extraction and automatic subsequent rounds are later milestones. Restart the host for a fresh lobby or to recover a boarding roster missing a pilot. Lobby state lives in memory for this playtest.

The launcher uses the original in-process bus so the first playtest needs only Node. For the separate R15 NATS two-worker launcher set CIRCULAR_DROP=1 in its parent command prompt and follow its existing NATS setup. Both shards receive the same frozen seat list. Player count is independent of worker count. Dynamic worker spawning is future work.

From the repository root run node --test prototypes/02-combat/circular-drop.test.js. This exercises real HTTP clients through the in-process gateway into the R15 simulation. LAN hardware, graphics performance and live NATS verification are separate checks.


Repository migration uses branch codex/circular-drop-playtest-01. Commit c274222 imports the original-labelled R15 archive, SHA-256 696a3af9a1ce338c19c41bbabaa02ac3253a2595a0c4c0aed97a80a0e4759d77. That archive is byte-identical to the integrated R15 release. The following commit adds Playtest 01. HTTP tests for 1, 3, 4 and 8 clients and the original server suite with SEATS=2 pass in the repository checkout.
