# MassDrift Reference Architecture (from the transcripts only)

Purpose: a factual record of how MassDrift's server works, as the developer describes it in three videos. It is the source of truth against design drift. It contains no outside advice and no inference beyond what is said.

## Sources and citation key

All files are in `/home/user/Classwork/mini_mmo/research/massdrift_transcripts/`.

| Label | File | Video |
|---|---|---|
| [NATS] | `Pasted text (2).txt` | "How I'm using NATS to build an MMO for 16,000 player battles" |
| [INTRO] | `Pasted text(20261123-000205).txt` | "Why (and how) I'm building an MMO for 16,000 player battles" |
| [TICK] | `Pasted text(20261123-000655).txt` | "Why (and how) my MMO uses a two-phase tick to run 16,000 player battles" |

`MANIFEST.txt` says a fourth file (`Pasted text (3).txt`) is a byte-identical duplicate of [TICK] and was omitted.

Citation form: (label, timestamp or short quote). Timestamps are approximate and come from the transcript text.

Caveats about the sources:
- These are auto-captioned. Some words are wrong or garbled. "Valky" is how the transcript spells the key-value store. It is probably Valkey, but the transcript never spells it that way. I write "Valky" when quoting.
- The first lines of each file ([NATS] line 1, [INTRO] lines 1-16, [TICK] line 1) are summary text from a tool, not the speaker. I used none of it.
- The speaker is one developer. I call him "the developer".
- Some passages are garbled. Where that matters, I say so.

---

## 0. Scaling model at a glance (read this first)
**One conductor. Many of everything else.**
- **Conductor: one.** It keeps everything in sync: it announces each tick and collects every pod's ack ("we have to have a conductor that keeps everything in sync", TICK ~17:15; it subscribes to all pods' acks by wildcard, NATS 5:23-5:46). The owner, who watched the videos, confirms there is a single conductor.
- **Everything else is pods with replicas** ("instead of having all of the game logic run on a single server in a single process, we split specific processes off into what we call pods", NATS):
  - workers: shards are spread over replicas ("put them on this replica ... that replica", NATS);
  - visibility pods and collision pods: numbered copies (vision.1, vision.2, collision.1, collision.2), "benefits the most from the horizontal scaling" (TICK ~14:10);
  - validators: stateless, so as many as needed;
  - gateways: "one of the most important ones that we do need to horizontally scale", because of fan-out bandwidth (TICK);
  - coordinator: spins up pods and places shards (copy count not stated).
- **Moving ships between workers is MassDrift's design (section 5).** Ships are sharded by player, and shards are placed on worker replicas. When a worker stops acking, the conductor gives its shards to another worker. That worker loads them from the recovery stream (the last 8 slices) and the intents store. The game slows briefly, and the shards move back later. **Rule for us:** copy this mechanism. Only fill in detail the videos skip (for example, a failure in the middle of a move) where it is actually needed, and label it as ours.
- **Rule for our design:** a job that grows with players belongs in a replicated pod, never in the conductor. The conductor only ticks and collects acks.
- **Fan-out (4th source, the fan-out video summary):** bandwidth to players grows with players squared. MassDrift designs for all 16,000 players in one fight. They pack each entity into 12-16 bytes (relative 21-bit coordinates, bit-packed flags, IDs sent once in sorted order), cutting traffic from 225 to 82 Gbps. They spend scalable server CPU (a per-observer calculation for every pair) to save network. Source: `mini_mmo/research/massdrift_transcripts/FANOUT_VIDEO_SUMMARY.md` (a summary of the video, not a transcript).

## 1. Overview

**Problem.** Support many players in one battle without time dilation.
- "can we make a game that supports not just 100 people, not just a thousand players, but 16,000 players in a single seamless world without depending on time dilation." (INTRO, 1:23-1:39)
- "To support 16,000 players in a single battle, I decided to take a microservices approach." (NATS, 0:01)

**Why a single thread fails.** "the common pattern here is you have your game server logic and it runs typically on a single thread... as that number of players goes up then you don't have enough time in that tick window to process all of the inputs and process all the outputs." (INTRO, 1:48-2:11)

**Why zones fail.** Splitting players across map zones fails when everyone fights in one place: "when all of the players get together and decide to have one big fight in one place, the servers can't cope and they can't keep up." (INTRO, 2:16-2:35)

**The idea.** "What if we didn't shard the players by where they were? We just sharded the players themselves." (INTRO, 2:39-2:45)

**Scale numbers the developer gives.**
- Target: 16,000 players in one battle (all three videos).
- "in the load testing I've done so far, I've managed to achieve zero time dilation at 8,000 players, all flying around, all shooting each other" (INTRO, 7:06-7:16).
- 12,000 player stress test, run "locally just on my my very small home lab setup" (TICK, 18:04).
- 4,000 player stress test, all firing torpedo volleys and rail guns at one player. Network bytes per second were "nothing scary". P99 latency was "about, you know, 2.9 3 milliseconds" (NATS, 12:20-12:58).
- 1,000 player test footage, no time dilation (INTRO, 6:57-7:03).
- "we can scale to tens of thousands of players potentially" (INTRO, 9:36-9:38).
- Example shard count: "let's say we split them into 72 different shards" (INTRO, 2:50-2:52). This is an example, not a stated fixed value.
- Gateways: "handle all of the network connectivity to maybe a few hundred players each" (INTRO, 3:46-3:50).
- Demo cluster: "three workers, worker 0, one, and two. And they each have one3 of the shards" on "a three node cluster that I'm running on Kubernetes" (NATS, 7:27).

**Server authority.** "There's no client side authority here, which means that players cannot hack, they cannot cheat." "the server will not send you the location of players that are outside of your line of sight." (INTRO, 7:20-7:35)

**Game-type limits the developer states.**
- The approach "might not be appropriate for a Twitch shooter, but for a slower paced, more tactical game, this is perfectly acceptable." (NATS, 12:58-13:05)
- The two-phase tick "doesn't lend itself well to things like first-person shooters." (TICK, 5:29-6:00)

---

## 2. Services / pods

The developer's framing: "instead of having all of the game logic run on a single server in a single process, we split specific processes off into what we call pods." (NATS, 0:01-0:31)

Scaling rule for all services: "made sure that each one of those microservices could have multiple instances" (INTRO, 3:33-3:37). They run in Kubernetes (TICK, 17:50; NATS, 7:27).

### 2.1 Conductor
- **Does:** Tells all other services when a tick starts, then waits for them to acknowledge completion before the next tick. "we have a conductor that's going to tell all of the other services when a tick starts and wait for them to acknowledge that it's completed before progressing to the next tick." (NATS, 1:07)
- **Does (failure):** Detects a worker that stops acknowledging ticks, and after a timeout reassigns its shards. "the conductor is going to detect that it's not acknowledging its ticks. And after a timeout, it's going to tell worker two, you're taking over these shards." (NATS, 14:10)
- **Does (return):** Moves shards back after a set number of ticks (see section 5).
- **Talks to:** Publishes the tick start on the NATS subject "combat sync tick". Subscribes to the ack subjects with a wildcard, "all of the pods that start with that combat sync act" (NATS, 5:30-6:18).
- **Does NOT do:** Game logic is not described for it. The transcripts do not say what else it does.
- **Scaling:** one conductor (see section 0). It is the only singular service; everything else is pods with replicas.

### 2.2 Coordinator
- **Does:** "a dedicated coordinator that's going to help spin all of this up and help to maintain and manage the load on the system and the configuration." (NATS, 1:07-1:30)
- **Does NOT do:** Not described beyond that sentence.
- **Scaling and connections:** Not stated in the transcripts.

### 2.3 Workers (worker pods)
- **Does:** Own players. "the worker pods that's going to handle the actual ownership of the players themselves and when action is taken, what actually happens to that player" (INTRO, 4:02-4:11). "the main worker, which is going to keep track of player positions as well as damage application." (NATS, 0:47-0:57)
- **Does:** Run the two-phase tick (section 3). Resolve rail gun hit claims, torpedo salvos, and apply damage and collision impulses to their own players (TICK, 6:48-13:36).
- **Publishes:** Player locations and states ("number of hit points and activations and perhaps things like their power and their modules"), torpedo salvo live locations, and rail gun shots (NATS, 11:48-12:20).
- **Scaling:** Several workers. Each holds a set of shards. Shards are moved between workers (section 4). The demo used three workers (NATS, 7:27).
- **Subscribes to:** The input subject for its own shard: "for a player that exists on shard 17, there's only one worker that's going to need that input. So that worker can subscribe to that specific shard." (NATS, 6:44-6:54)
- **Does NOT do:** Does not do line-of-sight or collision detection. Those belong to visibility and collision pods (INTRO, 4:12-4:26).

### 2.4 Visibility pods (also called visibility workers, "vision")
- **Does:** "visibility worker that sole job is to calculate who can see what." (INTRO, 4:12-4:19). Line of sight is "an ns squared problem" (TICK, 14:10-14:34).
- **How it works:** Each pod handles "a subset of those players". It receives the game slices that workers share. Because line of sight "at the moment at least is symmetric", each pair is tested once. A parity rule decides which pod tests it (section 7). Output is a per-player visibility bit map. Workers look up in it in O(1) ("an 01 lookup", transcript spelling) (TICK, 14:34-15:44).
- **Partials:** "we share the partials and then the worker is the one that can uh merge them all back together." (TICK, 16:11)
- **Tick:** It has no apply phase, so "we can use the whole tick window for this." (TICK, 15:44-15:51)
- **Positions used:** "these checks are done from the position of the player, not the position of the camera." (TICK, 16:24)
- **Scaling:** Multiple pods, each with a subset of players. A pod can be added live: "if we notice during gameplay that the visibility pod is struggling, we can add another one and migrate players over to that new pod." (NATS, 2:09-2:26)
- **Does NOT do:** Not responsible for players, so it does not run apply/calculate (TICK, 12:36-13:00, same logic for collision).

### 2.5 Collision pods
- **Does:** Detect collisions from the movement the workers share at swap, then send the impulse to the workers. "from the collision pod we say to all the other workers what the impulse was from that. But it's the workers themselves that apply that when they calculate the movement as part of phase two." (TICK, 13:00-13:36)
- **Tick:** "collision pods because they are not responsible for any workers, they don't have this two-phase apply and calculate tick. So, they can use the whole tick window for this." (TICK, 12:36-13:00)
- **Purpose of the design:** to avoid double counting. "How do we say which of these two players is actually colliding and which worker or which collision pod is going to be responsible." (TICK, 12:08-12:36)
- **Detection method:** "I'll go into a lot more detail on how we detect collisions in a later video." Not stated in these videos.
- **Scaling:** Multiple instances are implied: "the collision worker", "collision.1 ... collision.2" (NATS, 5:46-6:18). How shards or work are split among collision pods is not stated.

### 2.6 Validators
- **Does:** First-pass input check, "to take load and strain for maybe invalid or or denial of service attacks" (INTRO, 3:53-3:57). "validates the player inputs because it's going to be aware of the game logic and reject invalid or potentially malicious inputs." (NATS, 0:37-0:47). Example checks: "can you actually activate your rail guns? Are they off cool down? We are going to check these again, but it's a first pass to try and reduce load from the workers." (TICK, 6:48-7:10)
- **State:** Stateless. "the validators don't have player shards because they can actually process any input as they come in. They are stateless in a sense." (NATS, 11:06-11:27)
- **Output:** After acknowledging, they pass the input "on to either the worker or to Valky, which is where I'm actually storing the intents for now" (NATS, 11:27-11:48).
- **Tick:** "these again don't really need to fit into this tick window either. They are just going to process inputs as soon as they come in." (TICK, 17:15-18:04)
- **Scaling:** Multiple. If one fails to acknowledge, the message goes to another one (NATS, 11:06). They read from a durable pull consumer called "combat validator" on the stream "raw inputs" (NATS, 10:31).

### 2.7 Intents store (Valky)
- **Does:** "we're actually going to store the intents in Valky as a way of having shared memory that any of the workers can read from" (TICK, 7:10-7:21).
- **Status:** "which is where I'm actually storing the intents for now, but I'll probably go into that in a bit more detail in a later video." (NATS, 11:27-11:48)
- **Scaling, schema, retention, and the exact data stored:** Not stated in the transcripts.

### 2.8 Gateways
- **Does:** Hold connections to player clients. "dedicated gateway pods that are responsible for maintaining the connections to the player clients." (NATS, 0:01-0:31). "handle all of the network connectivity to maybe a few hundred players each." (INTRO, 3:46-3:50)
- **Fan-out:** "The gateways are one of the most important ones that we do need to horizontally scale because just the amount of bandwidth that they need to actually fan out this data to all the players is enormous. And by having these be horizontally scalable in Kubernetes, we get failover and things like that as well." (TICK, 17:15-18:04)
- **Inputs:** The client sends "raw inputs" through the gateway into a stream (NATS, 10:31). Gateways subscribe to worker location publications (NATS, 6:30-6:44).
- **Tick:** "the clients aren't aware of any of this... They are going to send their inputs at any time, and they are going to be getting the game states at the end of every tick." (TICK, 17:50-18:04)
- **Not stated:** how a client is assigned to a gateway, how many gateways serve 16,000 players, and how the per-client fan-out is encoded. The developer defers fan-out to a later video: "network fan out. How do you send 16,000 player locations to 16,000 other players?" (INTRO, 8:15-8:20).

### 2.9 Recovery stream (JetStream)
See section 5. In short: a JetStream stream named "combat recovery" that keeps "the most recent eight slices from every single worker" (NATS, 13:34-14:10).

### 2.10 Raw inputs stream (JetStream)
- A stream named "raw inputs". A durable pull consumer named "combat validator" holds each input "until a validator has received that message and acknowledged it." (NATS, 10:31-11:06)
- Reason: "for player inputs, if a player thinks they've pressed a key and that does not get processed by the server, that's a frustrating experience. So that's where durability is more key." (NATS, 10:16-10:31)
- Retention length and size: Not stated in the transcripts.

### 2.11 NATS message bus
Covered in section 6.

---

## 3. The tick

**Basic loop.** The conductor says "here's the start of the tick", the pods work, and "when all of those pods have finished their work they will tell the conductor that it's completed and they can progress the next tick." (INTRO, 4:26-4:41)

**Tick rate.** Not stated as a number. Two hints only:
- About publishing locations: "if you were to miss a tick, that's fine. You can just wait for the next one. It's only going to be 400 milliseconds." (NATS, 10:03-10:16). This may refer to the tick length, but he does not say "the tick rate is".
- "the tick times can be long in the worker itself" (TICK, 7:21).

**Why two phases.** A single thread keeps order. Multiple threads reading and writing the same memory cause tearing, crashes, or lock contention. "split every game tick into two phases, the apply phase and the calculate phase. And this has been inspired by map reduce" (TICK, 3:09-3:32).

**Worker phases** (TICK, 3:39-5:29):
1. **Apply.** "the first thing that they're going to do in any tick is apply any of the output from the previous tick to any of the players that they own."
2. **Calculate.** "do the calculations... for any of the players that it owns, and either write them if it's safe to or buffer them for the next tick."
3. **Swap.** "if we have multiple workers, we will actually share our version of the game, our slice of the game state and we'll swap that with all the other workers so everyone has a complete picture."

**Slice rule.** "worker zero can only write to slice zero but it can read from slice one." Calculated changes (weapons fire, movement, other state changes) are not written during calculation. They are "calculated... in that phase and then we'll write them and swap them right at the end." Cross-worker changes are buffered and sent "to the worker that is responsible for those players and they write them in the apply phase". "we lock at that halfway point so that we do read only to make sure there's no tearing and no lock contention at all." (TICK, 4:30-5:29)

**Consequence stated.** "any damage cannot be applied within the same tick... we have to wait until the next tick before we apply damage." (TICK, 5:29-6:05)

**Ordering rules.** Strict first-come ordering is lost, "but instead, we can have rules around this. So, we can say first we're going to settle all the hit claims, then we're going to apply all the damage, then we're going to announce all the kills before we let the player fire within that tick." Healing example: damage before healing "or vice versa". (TICK, 6:05-6:35)

**Phase two content.** "we're going to get any of the player inputs. We're going to resolve any moves, rail gun hits, PDCs" (TICK, 6:35-6:48).

**Garbled passage.** In [INTRO] (5:07-5:28) the two phases are described confusingly ("In phase one, we're actually going to apply anything that came out of the previous tick... And then in phase two, we're actually going to apply them"). The later [TICK] video names the phases apply and calculate. I use the [TICK] version.

**Movement and tunneling.** The worker stores start and end positions per tick. "if a rail gun were to pass between those two positions we need to test whether or not it would have hit them within that tick. So we avoid something called tunneling." (TICK, 7:21-8:01)

**Rail guns** (TICK, 8:01-10:15):
- The shooter's worker fires. The slug is a line segment. "in tick n + one in that phase two every single worker is aware of every single rail gun slug and it's going to check whether that rail gun slug has hit any of the players it is responsible for."
- Each worker that finds a hit claims it and computes the distance from the shooter using "point of closest approach math" between the slug's segment and the player's movement segment.
- A hit is resolved the following tick. The worker with the closest claim applies damage. Others "retire" the slug.

**Torpedoes** (TICK, 10:22-12:08):
- One worker owns the salvo, tracks it, and shares its movement. "Every worker is going to have the location of every torpedo salvo."
- The defender's worker announces point defense activation. "worker zero is actually the one that's going to resolve the hits against its own salvo. So, this is the defender authority model that we're also applying for rail guns."
- On detonation, "Anything within this area at the start of this tick will take damage which will be applied of course during that apply phase." Damage scales with closeness to center.

**Who waits on whom.**
- The conductor waits for acks from all pods (NATS, 1:07; INTRO, 4:29-4:41).
- Workers swap slices with all other workers (TICK, 4:16).
- Collision and visibility pods: whole tick window, no apply phase (TICK, 12:36-15:51).
- Validators and gateways are outside the tick window (TICK, 17:15-18:04). Clients get game state at the end of every tick.
- Whether a worker waits for all other workers' slices before starting the next tick, or only the conductor's go signal gates it: Not stated.

---

## 4. Sharding

**Shards are by player, not location.** "the players are allocated to a virtual shard." (NATS, 1:30). "Now, these shards aren't different worlds. They're not different solar systems. They're not separated by warp gates or stargates or loading screens. But all the logic for those players is handled by a different thread, different core, maybe even a different machine." (INTRO, 2:55-3:07)

**Why (as stated).** Zone-based splitting breaks when many players gather in one place (INTRO, 2:16-2:35). Sharding by player lets "when we add more players we can actually scale this out horizontally" (INTRO, 4:42-4:48).

**Assigning shards to pods.** "I can then allocate those shards to particular pods. Now, if I only have one pod, I'll put all the shards on a single pod. But what we can do in this architecture is make replicas of these pods and use that to divide the load out. And so by having these shards, I can say take a bunch of these shards, put them on this replica, take a bunch of other shards and put them on that replica." (NATS, 1:39-2:09)

**Moving shards while running.** "I can do this when we start the server, but we can even do this while the server is running." (NATS, 2:09). Also for live upgrades: "we can spin up a worker pod with the new version of the code, move the players over to it in flight without downtime." (NATS, 2:26-2:41)

**Demo layout.** Three workers, one third of the shards each, on different servers of a three-node Kubernetes cluster. Players on different workers could see and shoot each other (NATS, 7:27-8:19).

**Per-shard routing.** Inputs for a shard go to the one worker subscribed to that shard (NATS, 6:44-6:54).

**Not stated:** how players are allocated to shards (rule, hash, balance), the total shard count in practice, how a shard migration works step by step, and whether visibility and collision pods use the same shards. See section 9.

---

## 5. Failure and recovery

**What the developer says it does today.**
- "it's going to slow down the simulation and migrate those shards onto a worker that's still alive. So, we slow it down to make sure this worker that's just doubled its load potentially has time to run the simulation." (NATS, 2:41-3:13)
- "when that worker comes back or we spin up a new one, we're going to move that work back onto a live worker." (NATS, 3:13-3:21)

**Recovery stream contents.** "when a worker is completing its work, it will publish the live updates to a coreNAT subject and anything that's online will receive those messages, but it simultaneously writes to this combat recovery stream which is going to store the most recent eight slices from every single worker." (NATS, 13:34-14:10)

**Sequence on worker death** (NATS, 14:10-14:44):
1. The conductor detects that the worker is "not acknowledging its ticks".
2. "after a timeout, it's going to tell worker two, you're taking over these shards."
3. "Worker two is then going to read the latest committed state from that recovery stream and start managing those players."
4. "after a certain number of ticks, it's currently configured at 150. It's going to then move those shards back over to worker one."

**What the viewer sees** (NATS, 14:44-15:57): the game "is going to slow down. It's going to look like it freezes, but it is just slowed down." Players migrate. "Some of the players are going to flash for a single tick as they're migrated over." The game then speeds up as the simulation catches up.

**Moving shards back.** Two statements appear that the transcript does not reconcile:
- "after a certain number of ticks, it's currently configured at 150" (NATS, 14:21-14:44).
- "although worker one has come back, we're actually not going to migrate the players over until it has been up for uh at least I think it's configured to be about a minute at the moment." (NATS, 15:45-15:57)

**Input durability during failure.** If a validator fails to acknowledge, the input goes to another validator (NATS, 11:06). Missed location publishes are tolerated: "You can just wait for the next one." (NATS, 10:03)

**Warm spares.** Future, not built. "in future, what I'm going to do is have hot spares or warm spares of workers that don't have shards allocated that exist solely so that in the case of a failure, they are ready to pick up those players without dropping anything." (NATS, 3:21-3:38)

**Gateway failover.** "by having these be horizontally scalable in Kubernetes, we get failover and things like that as well." (TICK, 17:50)

**Not stated:** the timeout length, how the simulation is slowed, what happens if two workers die, or what happens if the conductor dies. Also not stated: whether a crash is replayed beyond the eight stored slices, and whether the intents in Valky are replayed.

---

## 6. Data flow

### 6.1 Technologies named
- **Kubernetes:** pods run on it; the demo was "a three node cluster that I'm running on Kubernetes" (NATS, 7:27); gateways are "horizontally scalable in Kubernetes" (TICK, 17:50).
- **NATS (core):** "a message bus approach. In this case, I'm using a piece of software called NATS." (NATS, 5:06). Reason given: direct links between pods cause "a combinatorial explosion of links. It's 55 just for the pods that we've got here" and make it hard to know whether a destination is live (NATS, 4:17-5:06).
- **NATS JetStream:** "adds persistence and durability on top of the core NATS functionality." (NATS, 9:28-9:40). Used for the raw inputs stream and the recovery stream.
- **Valky (spelled so in the transcript):** intents store (NATS, 11:27; TICK, 7:10).
- Not named anywhere: any database, any wire format, any language, any GPU or client engine.

### 6.2 Subjects and how pods find each other
- Start of tick: the conductor publishes on "combat sync tick"; all other pods subscribe (NATS, 5:23-5:46).
- Acks: "combat sync act" (the transcript's spelling; probably "ack") plus a name that identifies the pod, for example "collision.1", "collision.2", "vision.1", "vision.2". The conductor subscribes with a wildcard, so no change is needed when pods come and go (NATS, 5:46-6:30).
- Many-subscriber data (player locations): "the collision worker, the visibility workers, the gateways, and so on." (NATS, 6:30-6:44)
- Single-subscriber data (inputs for a shard): only the worker for that shard (NATS, 6:44-6:54).
- Adding pods: "Simply by continuing to publish to your subjects and simply by subscribing to the relevant subjects, we can add pods and remove pods as we please." (NATS, 7:03-7:27)
- Latency: "P99 latency of about, you know, 2.9 3 milliseconds" (NATS, 12:58).

### 6.3 Client to worker (inputs)
1. Client sends raw inputs to a gateway (NATS, 10:31).
2. Gateway puts them in the JetStream stream "raw inputs" (NATS, 10:31).
3. A validator, through the durable pull consumer "combat validator", checks and acknowledges. An unacknowledged message goes to another validator (NATS, 10:31-11:27).
4. The validator passes the input "on to either the worker or to Valky" (NATS, 11:27-11:48). The intent is stored in Valky "as a way of having shared memory that any of the workers can read from" (TICK, 7:10-7:21).
5. The worker re-checks: "We are going to check these again" (TICK, 6:48-7:10).

Which inputs go to the worker directly and which go to Valky: Not stated.

### 6.4 Worker to clients (state)
- Workers publish to core NATS subjects for player locations and states, torpedo salvos, and rail gun shots (NATS, 11:48-12:20). Gateways subscribe (NATS, 6:30).
- Workers share slices at swap for visibility and collision pods (TICK, 12:36, 14:34).
- Visibility bit maps go from visibility pods to workers (TICK, 14:51-16:24). Workers merge partials.
- Clients receive "the game states at the end of every tick" (TICK, 17:50-18:04). Only visible players are sent (INTRO, 7:30-7:35).

### 6.5 In memory vs stored
- In worker memory: the worker's own slice and read-only copies of other slices at swap (TICK, 4:16-5:29). The transcript does not use the words "in memory" for this.
- Stored (JetStream): raw inputs until acknowledged; the last eight slices per worker in the recovery stream (NATS, 10:31, 13:34).
- Stored (Valky): intents (NATS, 11:27).
- Not stated: where persistent player data, ship data, economy data, or the world map live.

---

## 7. Performance techniques

- **Core pinning.** "we can actually pin these workers to specific cores on a CPU." "These pods can run on the same server. They can run on different servers. But whatever we do, we do want to try and minimize the amount of hopping between cores that any given thread will do." (NATS, 3:38-4:00). Details are deferred: "a lot of the other optimizations we've done in a later video."
- **Two-phase tick, no locks.** No lock contention: workers write only their own slice and read others' slices after the swap (TICK, 4:30-5:29).
- **Offloading from workers.** Validators take "the load off of the main worker" (NATS, 0:37-0:57). Visibility and collision run in separate pods that use the whole tick window (TICK, 12:36-15:51).
- **Symmetric line of sight, tested once per pair.** Rule: "we add those two entity ids together and it is odd then the smaller entity ID worker is the one that resolves that. If it is even the entity ID which is greater is the pod that resolves it." (TICK, 14:51-15:44). The developer notes "at the moment at least is symmetric".
- **Visibility bit map.** One per player, O(1) lookup (TICK, 15:21-15:44).
- **Early send of bit maps.** "we also start sending these bit maps as soon as we can. We don't wait until the end of the tick here because otherwise we get a massive spike of bandwidth all at once" (TICK, 15:51-16:11).
- **Tunneling avoidance.** Start and end positions kept per tick; segment tests (TICK, 7:21-8:01).
- **Message bus instead of direct links.** Avoids a mesh of links; wildcard subscriptions (NATS, 4:17-6:30).
- **Subject filtering.** A worker receives only the inputs for its shard (NATS, 6:44-6:54).
- **Server-side line-of-sight filtering.** Positions outside a player's line of sight are not sent (INTRO, 7:30-7:35).
- **Hardware attitude.** "I'd sooner not throw a million dollars worth of hardware at something when optimization can handle it for me." (INTRO, 8:35-8:41). Network: the stress test traffic is small against "10 gigabits per second or potentially even 25 Gbits per second" (NATS, 12:40-12:56).
- **Encoding and compression:** Not stated in the transcripts. The word "optimization" appears only as a promise for later videos (section 8).

---

## 8. Temporary, planned, or promised later

Marked "for now" or "currently":
- Intents in Valky: "which is where I'm actually storing the intents for now, but I'll probably go into that in a bit more detail in a later video." (NATS, 11:27-11:48)
- Shards return after "a certain number of ticks, it's currently configured at 150" (NATS, 14:21).
- Return only after worker is up "I think it's configured to be about a minute at the moment" (NATS, 15:45).
- Failure handling "that's how it works today" (NATS, 3:21).
- Line of sight is symmetric "at the moment at least" (TICK, 14:51).
- Art: "developer art. This is going to be improved before the final version." (NATS, 8:00-8:19)

Planned, not built:
- Hot or warm spare workers (NATS, 3:21-3:38).
- Fix the one-tick flash when players migrate: "this is something I'm going to address in a future version." (NATS, 15:21)

Promised in later videos:
- Core pinning and "a lot of the other optimizations" (NATS, 4:00).
- Intents/Valky detail (NATS, 11:48).
- "each of these different workers and their roles and responsibilities" in the next video (TICK, 16:52).
- Collision detection method: "a later video" (TICK, 13:00).
- An eight-video weekly series (INTRO, 7:51-8:09): network fan-out ("How do you send 16,000 player locations to 16,000 other players?"), client rendering, optimization, ship trails on 16,000 ships "without melting everyone's GPUs", collisions across pods without double counting or missing, a showcase (episode 7), and "what's next" (episode 8) (INTRO, 8:15-9:40).
- Game design intent for episode 8: three factions "Planet Side lore", mixed with "Eve Online elements that are a little bit more casual" (INTRO, 9:42-10:30). The developer asks what the economy and loss should look like but does not decide.

---

## 9. Not stated in the transcripts

Economy and persistence
- Ledger, economy, currency, item, or loss handling.
- Any persistent database, player save data, or ship ownership storage.
- Crash restore beyond the last eight slices; long-term persistence of any kind.
- Retention or size limits for the raw inputs and recovery streams.
- What is stored in Valky besides "intents", and whether it is replicated or clustered.
- Player login, authentication, accounts.

World and map
- Map or world storage, size, asteroid data, and how line-of-sight obstacles are stored.
- Spatial structure used for collision or visibility (grid, tree, none).
- Zones, regions, or any location-based partitioning (the developer says none).

Tick
- Numeric tick rate, or the exact tick length (only "400 milliseconds" in passing, NATS 10:03).
- Whether a tick can overrun, and what happens if a pod is late (except worker death).
- How the "slow down" is implemented.
- Whether workers wait for each other's slices, or only for the conductor.
- How inputs are tied to a tick number.

Sharding
- Rule for assigning a player to a shard; the real shard count (72 is "let's say").
- Shard rebalancing policy, triggers, and who decides (conductor or coordinator).
- Step-by-step shard hand-off protocol: how state is frozen, copied, and switched, and how inputs and in-flight messages are handled during it.
- Whether visibility and collision pods follow the same shard split.
- What decides which worker owns a shared object such as a torpedo salvo or rail gun slug.
- How a player moves between shards, if ever.

Services
- Conductor and coordinator: number of replicas, leader election, what happens if either dies, and the coordinator's full role.
- Gateway scaling: count for 16,000 players, client-to-gateway assignment, reconnect, how fan-out data is encoded or compressed, and bandwidth numbers per client.
- Collision pod split: how work is divided among collision pods.
- Visibility pod split: how the "subset of players" is chosen.
- Validator rules in full.
- Anything about chat, matchmaking, or other services beyond those listed.

Failure
- Failure timeout value.
- Double failure, conductor failure, NATS failure, Valky failure.
- Whether the eight recovery slices are sent as full state or deltas.
- How a returned worker rejoins (beyond "moves the shards back").

Technology
- Programming language, wire format, serialization, compression.
- NATS cluster size, JetStream replication, and the exact stream configuration.
- Kubernetes details beyond pods and a three-node demo cluster; pinning mechanism.
- Test hardware for the 4,000 / 8,000 / 12,000 player tests beyond "very small home lab setup" and the three-node cluster.
- Whether the 16,000 target has been demonstrated: the highest tested is 12,000 (TICK, 18:04), and zero time dilation is claimed at 8,000 (INTRO, 7:06).

Client
- Client prediction, interpolation, rendering limits (promised for a later video).
- Client update rate and message size.
