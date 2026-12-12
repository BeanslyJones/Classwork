// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, the AUDITOR.  [OURS - gap-fill: HB 10.3 names it, nothing more] TEST ONLY, never shipped.
//
// It listens to everything a run says and checks the hand-off rules from the OUTSIDE: it reads the slices every worker publishes, the tick starts and
// the shard map versions, and it is TOLD what was accepted (the traffic calls packetSent, inputAccepted, oneoffAccepted after the write succeeded).
// It never asks a worker anything. Per tick it checks (HB 10.4; each threshold is a setting):
//   1  every planned move: the slot is in the old owner's slice at T-1 and the new owner's slice at T, and is never missing from every slice
//      (T = the first tick that carries the new map version)                                            test.check1.maxGapTicks
//   2  no slot in two workers' slices in the same tick, and no worker simulates a slot the tick's map version gives to someone else   test.check2.maxViolations
//   3  the ships in the slices are exactly admission's adds minus removes, every tick, and no ship is in two slots   test.check3.maxViolations
//   4  every accepted change packet applied exactly once (not before its applyAtTick); every one-off exactly once; the latest level input of every
//      ship applied or superseded, and no applied input that was never accepted                          test.check4.maxViolations
//   6  bytes the new owner pulled for one moved slot (its recovery section, replayed packets and one-offs, inputs)   test.handoffMaxBytesPerSlot
// BUILD 81 (step 4B) adds, every one measured from what the bus carried (slices, recovery messages, map versions, egress frames, hot-log entries, tick starts):
//   5  crash takeover: every slot of a fenced worker is simulated again within test.takeoverResumeTicks ticks after detection (the tick before the first tick that carries
//      the takeover map), and the world loses at most test.takeoverSlowTicks ticks of wall time (from the tick the worker missed to the tick after the slots resumed)
//   8  Hits applied once by the hit ship's worker. Reconstruct from landing projectiles and the previous defender roster,
//      then compare shot ids, tick, worker and damage deltas at each valid observation, including the first after recovery.
//   9  zombie fenced: no egress frame, hand-off load or worker report uses a slice or recovery message of a fenced worker above its lastGoodTick after the fence was in force
//  10  nothing lasting from an unconfirmed tick: every wreck, custody move and journal entry on the hot log is for a tick at or below the lastGoodTick the conductor had announced
//  11  gated copy loss: after a gated pod is killed the world stretches at most service.missTicksHandOut ticks (plus test.timingToleranceTicks), then runs normal length
// The fence rule used here is the auditor's OWN copy, written from the maps (fenceFor below); it shares no code with fence.js, which the readers use.
// Slices of a fenced worker above its lastGoodTick are INVALID: checks 2, 3, 4 and 8 do not count them (the new owner repeats that work; HB 5.3, 7.7). Build 80 H3: check 4 now also
// compares the one-offs and packets the workers LIST with the counters the slices CARRY (man, pk), and check 6 compares the bytes a worker REPORTS with the section size on the bus.
// A check with nothing to audit FAILS (no ships, no packets, no one-offs, a planned move that never happened, no hand-off bytes, too little traffic at the
// hand-off ticks: test.minAcrossMoves). Only checks 1 and 6 of a scenario that plans NO move and saw none are shown as n/a (not applicable): not a pass, not a failure.
// Violations are recorded with the tick and the worker; the count is complete, the list is cut at test.violationListMax.
//
//   const a = createAuditor({ bus, expectMoves });  await a.start();  a.packetSent({...}) ...;  const report = a.finish();  await a.stop();
// Check 11 [OURS - gap-fill]: require the conductor's dead event for the first missed ack as well as observed stretch, recovery and lease transfer.
'use strict';
const { createMapView } = require('./map-view.js');
const { TICK_SUBJECT } = require('../spine/conductor.js');
const { SLICE_SUBJECT, HANDOFF_SUBJECT, USED_SUBJECT, EVENT_SUBJECT } = require('./virtual-worker.js');
const { ACK_BASE } = require('../spine/conductor.js');
const { POD_SUBJECT, FRAME_SUBJECT } = require('./services.js');

const CHECK_NAMES = {
  '1': 'A planned move completes within one tick boundary',
  '2': 'No slot owned by two workers in the same tick',
  '3': 'No ship lost',
  '4': 'No accepted input or change packet lost',
  '5': 'Crash takeover resumes quickly',
  '6': 'Bytes moved per hand-off',
  '8': "Hits applied once by the hit ship's worker",
  '9': 'Zombie fenced',
  '10': 'Nothing lasting from an unconfirmed tick',
  '11': 'Gated copy loss',
};
const CHECK_IDS = Object.keys(CHECK_NAMES);
const sorted = list => list.slice().sort((a, b) => a - b);

const rnd = x => Number(x.toFixed(2)); // two decimals, for display

function createAuditor(opts) {
  const bus = opts.bus, g = bus.setting, expect = opts.expect || {};
  const view = createMapView({ bus, onShards: rec => { if (!versionSeen.has(rec.version)) versionSeen.set(rec.version, lastTickSeen); } });
  const versionSeen = new Map();      // map version -> the tick the auditor had last seen when the version reached it
  const ticks = new Map();            // tick -> { mapVersion, lastGoodTick }
  const tickAt = new Map();           // tick -> wall time (ms) its tick-start message reached the auditor
  const slices = new Map();           // tick -> Map(worker -> slice body)
  const sliceAt = new Map();          // 'worker/tick' -> the tick the auditor was in when that slice arrived
  const recShots = new Map();        // 'worker/tick' -> projectiles in that worker's recovery messages for that tick
  const recBytes = new Map();         // 'worker/tick' -> Map(slot -> bytes of the section) as the bus carried it
  const packets = new Map();          // id -> { id, slot, ship, applyAtTick, kind }
  const inputs = new Map();           // ship -> [{ seq, tick }]
  const oneoffs = new Map();          // id -> { slot, ship, tick }
  const handoffs = [];                // events from the workers: { worker, slot, tick, bytes, ... }
  const acks = new Map();             // tick -> Set('role/member'): the acks the bus carried (check 10 good ticks)
  const frames = [], useds = [], lasting = [], podEvents = [], gatedDeaths = [], faults = [], kills = [];
  const unsub = [];
  let lastTickSeen = -1, lastGoodSeen = -1, lastSliceTick = -1, dupTicks = 0, finished = null;

  async function start() {
    await view.start();
    unsub.push(bus.subscribe(TICK_SUBJECT, env => {
      const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
      if (tickAt.has(b.tick)) { dupTicks++; return; }
      lastTickSeen = Math.max(lastTickSeen, b.tick); lastGoodSeen = Math.max(lastGoodSeen, b.lastGoodTick);
      tickAt.set(b.tick, performance.now()); ticks.set(b.tick, { mapVersion: b.mapVersion, lastGoodTick: b.lastGoodTick });
    }));
    unsub.push(bus.subscribe(SLICE_SUBJECT + '.>', env => {
      const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
      let m = slices.get(b.tick); if (!m) slices.set(b.tick, m = new Map());
      // The per-shard gateway projection duplicates slot data. Keep only the
      // audit fields and terminal shots, never an extra full fleet per tick.
      const { shards, projectiles, ...record } = b;
      record.projectiles = (projectiles || []).filter(q => q.landsAt === b.tick);
      m.set(b.worker, record); sliceAt.set(b.worker + '/' + b.tick, lastTickSeen); if (b.tick > lastSliceTick) lastSliceTick = b.tick;
    }));
    unsub.push(bus.subscribe('combat.recovery.>', env => { // the recovery messages the bus carries: projectiles, and the size of each slot's section
      const b = env.body; if (!b || !Number.isInteger(b.tick) || !b.sections) return;
      const key = b.worker + '/' + b.tick, list = recShots.get(key) || [], sizes = recBytes.get(key) || new Map();
      for (const [slot, sec] of Object.entries(b.sections)) { for (const q of sec.projectiles || []) if (q.landsAt === b.tick) list.push({ slot: +slot, q }); sizes.set(+slot, Buffer.byteLength(JSON.stringify(sec))); }
      recShots.set(key, list); recBytes.set(key, sizes);
    }));
    unsub.push(bus.subscribe(HANDOFF_SUBJECT, env => { if (env.body) handoffs.push(env.body); }));
    unsub.push(bus.subscribe(FRAME_SUBJECT + '.>', env => { if (env.body) frames.push(env.body); }));
    unsub.push(bus.subscribe(USED_SUBJECT, env => { const b = env.body; if (b && Array.isArray(b.used)) for (const u of b.used) useds.push(Object.assign({ by: b.by, at: b.at }, u)); }));
    unsub.push(bus.subscribe('value.>', env => { const b = env.body || {}; lasting.push({ id: env.id, kind: b.kind, tick: env.tick, seenTick: b.seenTick, goodSeen: lastGoodSeen, arrivalTick: lastTickSeen, worker: b.worker, ship: b.ship }); }));
    unsub.push(bus.subscribe(ACK_BASE + '.>', env => {
      const m = /^ack\.(?<role>[^.]+)\.(?<member>.+)\.(?<tick>\d+)$/.exec(String(env.id)); if (!m) return;
      const n = +m.groups.tick; let set = acks.get(n); if (!set) acks.set(n, set = new Set()); set.add(m.groups.role + '/' + m.groups.member);
    }));
    unsub.push(bus.subscribe(POD_SUBJECT, env => { if (env.body) podEvents.push(Object.assign({ seenTick: lastTickSeen }, env.body)); }));
    unsub.push(bus.subscribe(EVENT_SUBJECT, env => { if (env.body) kills.push(env.body); }));
  }
  async function stop() { while (unsub.length) { try { unsub.pop()(); } catch (_) {} } await view.stop(); }

  // ---- what the traffic and the world tell the auditor (after the write succeeded / the fault was injected) ----
  function packetSent(p) { packets.set(p.id, { id: p.id, slot: p.slot, ship: p.ship, applyAtTick: p.applyAtTick, kind: p.kind, sentAt: lastTickSeen }); }
  function inputAccepted(i) { let l = inputs.get(i.ship); if (!l) inputs.set(i.ship, l = []); l.push({ seq: i.seq, tick: lastTickSeen, slot: i.slot }); }
  function oneoffAccepted(o) { oneoffs.set(o.id, { slot: o.slot, ship: o.ship, tick: lastTickSeen }); }
  function gatedDead(event) { gatedDeaths.push({ ...event }); }
  function fault(f) { faults.push(Object.assign({}, f)); }

  // The auditor's own fence rule, from the maps: a worker is fenced from the version where it is listed `fenced` (with its lastGoodTick) until a later version lists it otherwise.
  function fenceIntervals() {
    const open = new Map(), out = new Map();
    for (const v of view.versions()) {
      const rec = view.record(v);
      for (const [w, info] of Object.entries(rec.workers || {})) {
        if (info.state === 'fenced' && !open.has(w)) { const it = { worker: w, L: info.lastGoodTick, from: rec.fromTick, until: Infinity, version: v }; open.set(w, it); if (!out.has(w)) out.set(w, []); out.get(w).push(it); }
        else if (info.state !== 'fenced' && open.has(w)) { open.get(w).until = rec.fromTick; open.delete(w); }
      }
    }
    return out;
  }

  // ---- the checks ----
  function evaluate() {
    const deadline = g('test.auditDeadlineTicks'), listMax = g('test.violationListMax');
    const intervals = fenceIntervals();
    const fencedAt = (w, t) => (intervals.get(w) || []).find(i => Number.isInteger(i.L) && t > i.L && t < i.until) || null; // a slice or message of worker w for tick t is invalid
    const sliceTicks = sorted(Array.from(slices.keys()));
    const lastAudit = lastSliceTick - 1; // the newest tick may still be missing slices
    const auditTicks = sliceTicks.filter(n => n <= lastAudit);
    const valid = new Map(); // tick -> Map(worker -> slice) without the slices of a fenced worker above its lastGoodTick
    for (const n of sliceTicks) { const m = new Map(); for (const [w, b] of slices.get(n)) if (!fencedAt(w, n)) m.set(w, b); valid.set(n, m); }
    const viol = {}, counts = {};
    for (const id of CHECK_IDS) { viol[id] = []; counts[id] = 0; }
    const v = (check, tick, worker, what) => { counts[check]++; if (viol[check].length < listMax) viol[check].push({ check, tick, worker: worker || null, what }); };
    const inSlice = (n, w, slot) => { const s = valid.get(n); const b = s && s.get(w); return !!(b && b.slots && b.slots[slot]); };
    const anywhere = (n, slot) => { const s = valid.get(n); if (!s) return false; for (const b of s.values()) if (b.slots && b.slots[slot]) return true; return false; };
    const firstSeen = (slot, from, to) => { for (let n = from; n <= to; n++) if (anywhere(n, slot)) return n; return undefined; };

    // check 2: owners per tick
    for (const n of auditTicks) {
      const bySlot = new Map(), t = ticks.get(n);
      for (const [w, b] of valid.get(n)) for (const slot of Object.keys(b.slots || {})) { if (!bySlot.has(slot)) bySlot.set(slot, []); bySlot.get(slot).push(w); }
      for (const [slot, ws] of bySlot) {
        if (ws.length > 1) v('2', n, ws.join('+'), 'slot ' + slot + ' is in the slices of ' + ws.join(' and '));
        const ver = t ? t.mapVersion : 0, owner = ver ? view.ownerOf(ver, +slot) : null;
        if (ws.length === 1 && owner && ws[0] !== owner) v('2', n, ws[0], 'slot ' + slot + ' simulated by ' + ws[0] + ' but map version ' + ver + ' gives it to ' + owner);
      }
    }

    // map versions: planned moves, crash takeovers, orphaned shards
    const moves = [], takeovers = [], orphans = [], converted = [], versions = view.versions();
    const firstTickOf = ver => { for (const n of sorted(Array.from(ticks.keys()))) if (ticks.get(n).mapVersion >= ver) return n; return null; };
    for (let i = 1; i < versions.length; i++) {
      const prev = versions[i - 1], cur = versions[i], rec = view.record(cur), T = firstTickOf(cur);
      for (let slot = 0; slot < g('slots.count'); slot++) {
        const a = view.ownerOf(prev, slot), b = view.ownerOf(cur, slot);
        if (!a || !b || a === b) continue;
        const wa = rec.workers && rec.workers[a];
        if (wa && wa.state === 'fenced') continue; // a crash takeover, not a planned move
        const ia = (intervals.get(a) || []).find(x => x.version > prev && T !== null && x.L < T - 1), ib = (intervals.get(b) || []).find(x => x.version > prev && T !== null && x.L < T);
        if (ia || ib) { converted.push({ slot, from: a, to: b, tick: T, why: ia ? 'old owner ' + a + ' died first' : 'new owner ' + b + ' died first' }); continue; } // the move became a crash takeover
        moves.push({ slot, from: a, to: b, version: cur, tick: T, writtenAtTick: versionSeen.get(cur) });
      }
    }
    for (const list of intervals.values()) for (const it of list) { // a crash takeover per fenced worker
      const ix = versions.indexOf(it.version), prev = ix > 0 ? versions[ix - 1] : it.version, rec = view.record(it.version);
      const v0 = (ticks.get(it.L + 1) && ticks.get(it.L + 1).mapVersion) || prev, D = it.from - 1;
      const t = { worker: it.worker, L: it.L, version: it.version, fromTick: it.from, detected: D, slots: [], resumed: {}, orphaned: [] };
      for (const slot of view.slotsOwnedBy(v0, it.worker)) {
        const owner = view.ownerOf(it.version, slot);
        if (!owner) { t.orphaned.push(slot); orphans.push({ slot, worker: it.worker, version: it.version, fromTick: it.from, detected: D }); continue; }
        t.slots.push({ slot, owner });
      }
      void rec; takeovers.push(t);
    }
    for (const t of takeovers) for (const s of t.slots) { s.R = firstSeen(s.slot, t.fromTick, lastAudit); }
    for (const o of orphans) { // the coordinator places an orphaned shard later (a new version with an owner)
      let placed = null; for (const ver of versions) if (ver > o.version && view.ownerOf(ver, o.slot)) { placed = ver; break; }
      o.placedVersion = placed; o.R = placed ? firstSeen(o.slot, view.record(placed).fromTick, lastAudit) : undefined;
    }

    // check 1: planned moves, read from the map versions
    let effective = 0, gapMax = 0;
    for (const m of moves) {
      if (m.tick === null || m.tick > lastAudit) { m.pending = true; continue; }
      effective++;
      if (m.tick - 1 >= sliceTicks[0] && !inSlice(m.tick - 1, m.from, m.slot)) v('1', m.tick - 1, m.from, 'slot ' + m.slot + ' is not in ' + m.from + '\'s slice at T-1 (move to ' + m.to + ' at T=' + m.tick + ')');
      if (!inSlice(m.tick, m.to, m.slot)) v('1', m.tick, m.to, 'slot ' + m.slot + ' is not in ' + m.to + '\'s slice at T=' + m.tick);
      if (inSlice(m.tick, m.from, m.slot)) v('1', m.tick, m.from, 'slot ' + m.slot + ' is still in ' + m.from + '\'s slice at T=' + m.tick);
      let gap = 0; for (let n = m.tick; n <= lastAudit && !anywhere(n, m.slot); n++) gap++;
      m.gapTicks = gap; if (gap > gapMax) gapMax = gap;
      if (gap > g('test.check1.maxGapTicks')) v('1', m.tick, m.to, 'slot ' + m.slot + ' is in no slice for ' + gap + ' ticks from T=' + m.tick);
    }

    // check 5: crash takeover
    const resumeMax = g('test.takeoverResumeTicks'), slowMax = g('test.takeoverSlowTicks'), tol = g('test.timingToleranceTicks'), tickMs = g('tick.ms');
    let resumeWorst = 0, slowWorst = 0, resumedSlots = 0;
    for (const t of takeovers) {
      let Rmax = -1;
      for (const s of t.slots) {
        if (s.R === undefined) { if (lastAudit >= t.detected + resumeMax) v('5', t.fromTick, s.owner, 'slot ' + s.slot + ' of ' + t.worker + ' was never simulated again after the takeover by ' + s.owner + ' (detected at tick ' + t.detected + ')'); continue; }
        resumedSlots++; const took = s.R - t.detected; if (took > resumeWorst) resumeWorst = took; if (s.R > Rmax) Rmax = s.R;
        if (took > resumeMax) v('5', s.R, s.owner, 'slot ' + s.slot + ' of ' + t.worker + ' resumed on ' + s.owner + ' at tick ' + s.R + ', ' + took + ' ticks after detection at tick ' + t.detected + ' (limit ' + resumeMax + ')');
      }
      t.resumeTick = Rmax;
      if (Rmax >= 0 && tickAt.has(Rmax + 1) && tickAt.has(t.detected)) {
        const slow = (tickAt.get(Rmax + 1) - tickAt.get(t.detected)) / tickMs - (Rmax + 1 - t.detected);
        t.slowTicks = rnd(slow); if (slow > slowWorst) slowWorst = slow;
        if (slow > slowMax + tol) v('5', t.detected, t.worker, 'the world lost ' + t.slowTicks + ' ticks of wall time from tick ' + t.detected + ' to the tick after ' + t.worker + '\'s slots resumed at ' + Rmax + ' (limit ' + slowMax + ')');
      }
    }

    // check 3: ship count, every tick (a crashed worker's slots are frozen, not lost, from the tick after its lastGoodTick until they resume; HB 5.2 "the single-tick flash")
    const frozen = new Map(); // slot -> [[from, to]]
    const freeze = (slot, from, to) => { if (!frozen.has(slot)) frozen.set(slot, []); frozen.get(slot).push([from, to]); };
    for (const t of takeovers) for (const s of t.slots) freeze(s.slot, t.L + 1, Math.min(s.R === undefined ? Infinity : s.R - 1, t.fromTick + resumeMax - 1));
    for (const o of orphans) freeze(o.slot, (intervals.get(o.worker).find(i => i.version === o.version) || { L: o.fromTick - 1 }).L + 1, Math.min(o.R === undefined ? Infinity : o.R - 1, o.detected + g('test.orphanResumeMaxTicks')));
    const isFrozen = (slot, n) => (frozen.get(slot) || []).some(([a, b]) => n >= a && n <= b);
    const adds = new Map(), removes = new Map();
    for (const p of packets.values()) {
      if (p.kind === 'add-ship') adds.set(p.ship, Math.min(adds.has(p.ship) ? adds.get(p.ship) : Infinity, p.applyAtTick));
      else if (p.kind === 'remove-ship') removes.set(p.ship, p.applyAtTick);
    }
    const firstAdd = adds.size ? Math.min(...adds.values()) : Infinity;
    function packetSlot(ship) { for (const p of packets.values()) if (p.ship === ship && p.kind === 'add-ship') return p.slot; return null; }
    let shipTicks = 0, shipMax = 0;
    for (const n of auditTicks) {
      if (n < firstAdd) continue;
      const present = new Map(), t = ticks.get(n);
      for (const [w, b] of valid.get(n)) for (const [slot, s] of Object.entries(b.slots || {})) for (const sh of s.ships || []) {
        if (present.has(sh.id)) v('3', n, w, 'ship ' + sh.id + ' is in two slots/slices (' + present.get(sh.id).worker + ' and ' + w + ')'); else present.set(sh.id, { worker: w, slot });
      }
      let want = 0;
      for (const [ship, at] of adds) {
        if (at > n || (removes.has(ship) && removes.get(ship) <= n)) continue;
        want++;
        if (!present.has(ship)) { const slot = packetSlot(ship); if (isFrozen(slot, n)) continue; const owner = t && t.mapVersion && slot !== null ? view.ownerOf(t.mapVersion, slot) : null; v('3', n, owner, 'ship ' + ship + ' (slot ' + slot + ') is in no slice'); }
      }
      for (const [ship, at] of present) { const a = adds.get(ship); if (a === undefined || a > n || (removes.has(ship) && removes.get(ship) <= n)) v('3', n, at.worker, 'ship ' + ship + ' is in a slice but admission has not added it or has removed it'); }
      shipTicks++; if (want > shipMax) shipMax = want;
    }

    // check 4: packets, one-offs, level inputs (what the workers LIST), and the counters the slices carry (what the bus carried; build 80 H3)
    const appliedP = new Map(), appliedO = new Map(), seqAt = new Map(), appliedHits = new Map();
    for (const n of auditTicks) for (const [w, b] of valid.get(n)) for (const [slot, a] of Object.entries(((b.audit || {}).slots) || {})) {
      for (const pid of a.applied || []) { if (!appliedP.has(pid)) appliedP.set(pid, []); appliedP.get(pid).push({ tick: n, worker: w, slot }); }
      for (const oid of a.oneoffs || []) { if (!appliedO.has(oid)) appliedO.set(oid, []); appliedO.get(oid).push({ tick: n, worker: w, slot }); }
      for (const cid of a.hitIds || []) { if (!appliedHits.has(cid)) appliedHits.set(cid, []); appliedHits.get(cid).push({ tick: n, worker: w, slot }); }
      for (const [ship, seq] of Object.entries(a.inputs || {})) seqAt.set(n + '/' + ship, seq);
    }
    for (const p of packets.values()) {
      const apps = appliedP.get(p.id) || [];
      if (apps.length > 1) v('4', apps[1].tick, apps[1].worker, 'change packet ' + p.id + ' applied ' + apps.length + ' times (ticks ' + apps.map(x => x.tick).join(', ') + ')');
      else if (!apps.length && p.applyAtTick + deadline <= lastAudit) v('4', p.applyAtTick, null, 'change packet ' + p.id + ' (slot ' + p.slot + ') never applied');
      else if (apps.length && apps[0].tick < p.applyAtTick) v('4', apps[0].tick, apps[0].worker, 'change packet ' + p.id + ' applied at ' + apps[0].tick + ' before its applyAtTick ' + p.applyAtTick);
    }
    for (const [pid, apps] of appliedP) if (!packets.has(pid)) v('4', apps[0].tick, apps[0].worker, 'change packet ' + pid + ' applied but never accepted');
    for (const [oid, o] of oneoffs) {
      const apps = appliedO.get(oid) || [];
      if (apps.length > 1) v('4', apps[1].tick, apps[1].worker, 'one-off ' + oid + ' applied ' + apps.length + ' times');
      else if (!apps.length && o.tick + deadline <= lastAudit) v('4', o.tick, null, 'one-off ' + oid + ' (slot ' + o.slot + ') never applied');
    }
    for (const [oid, apps] of appliedO) if (!oneoffs.has(oid)) v('4', apps[0].tick, apps[0].worker, 'one-off ' + oid + ' applied but never accepted');
    let inputsAccepted = 0, appliedInputTicks = 0;
    for (const [ship, list] of inputs) {
      inputsAccepted += list.length;
      const known = new Set(list.map(x => x.seq)), flagged = new Set();
      for (const n of auditTicks) {
        const key = n + '/' + ship, here = Array.from(valid.get(n).values()).some(b => Object.values(b.slots || {}).some(s => (s.ships || []).some(x => x.id === ship)));
        if (!here) continue;
        const applied = seqAt.get(key) || 0;
        if (applied) appliedInputTicks++;
        let due = 0; for (const x of list) if (x.tick + deadline <= n && x.seq > due) due = x.seq;
        if (applied < due && !flagged.has('lost')) { flagged.add('lost'); v('4', n, null, 'level input seq ' + due + ' of ship ' + ship + ' not applied by tick ' + n + ' (applied ' + applied + ')'); }
        if (applied && !known.has(applied) && !flagged.has('phantom')) { flagged.add('phantom'); v('4', n, null, 'ship ' + ship + ' applied input seq ' + applied + ' that was never accepted'); }
      }
    }
    // the slices' own counters (one-offs applied: man, ammo packets applied: pk) against what was accepted: what the bus carried, not what a worker lists
    const lastObs = new Map(); // ship -> { n, ship record } the newest valid observation
    for (const n of auditTicks) for (const b of valid.get(n).values()) for (const s of Object.values(b.slots || {})) for (const sh of s.ships || []) lastObs.set(sh.id, { n, sh });
    for (const [ship, o] of lastObs) {
      const oo = Array.from(oneoffs.values()).filter(x => x.ship === ship), pk = Array.from(packets.values()).filter(x => x.ship === ship && x.kind === 'ammo');
      const manLow = oo.filter(x => x.tick + deadline <= o.n).length, pkLow = pk.filter(x => x.applyAtTick + deadline <= o.n).length;
      if (o.sh.man > oo.length || o.sh.man < manLow) v('4', o.n, null, 'ship ' + ship + ' carries ' + o.sh.man + ' one-offs applied, but ' + oo.length + ' were accepted (' + manLow + ' due)');
      if (o.sh.pk > pk.length || o.sh.pk < pkLow) v('4', o.n, null, 'ship ' + ship + ' carries ' + o.sh.pk + ' resupply packets applied, but ' + pk.length + ' were accepted (' + pkLow + ' due)');
    }

    // check 6: bytes per hand-off, and a recorded hand-off for every planned move. The size of the section is read from the recovery message the bus carried (build 80 H3).
    const maxBytes = g('test.handoffMaxBytesPerSlot');
    let bytesMax = 0, bytesSum = 0;
    for (const h of handoffs) {
      const onBus = recBytes.get(h.fromWorker + '/' + h.fromTick), busSection = onBus ? onBus.get(h.slot) : undefined;
      let bytes = h.bytes;
      if (busSection !== undefined) {
        if (busSection !== h.sectionBytes) v('6', h.tick, h.worker, 'slot ' + h.slot + ': ' + h.worker + ' reported a ' + h.sectionBytes + ' byte section but the bus carried ' + busSection + ' bytes (from ' + h.fromWorker + ' at tick ' + h.fromTick + ')');
        bytes = h.bytes - h.sectionBytes + busSection;
      }
      bytesSum += bytes; if (bytes > bytesMax) bytesMax = bytes; if (bytes > maxBytes) v('6', h.tick, h.worker, 'slot ' + h.slot + ' moved ' + bytes + ' bytes (limit ' + maxBytes + ')');
    }
    for (const m of moves) if (!m.pending && !handoffs.some(h => h.slot === m.slot && h.worker === m.to && h.tick >= m.tick - 1)) v('6', m.tick, m.to, 'no hand-off bytes recorded for slot ' + m.slot + ' (planned move to ' + m.to + ')');

    // Check 8 [OURS - gap-fill]. Rebuild from valid shots independently of the worker. A frozen defender retains its
    // last roster and pending hits until its next valid slice. Hits precede changes, including a same-tick removal.
    const hits = new Map(), roster = new Map(), pendingHits = new Map(), fencedShots = new Map();
    const uncheckable = new Set(), targets = new Set(), shooters = new Set();
    let cross = 0, invalidHits = 0, hitsApplied = 0;
    const shipsChecked = lastObs.size;
    for (const n of auditTicks) {
      const version = ticks.get(n)?.mapVersion || view.versionAt(n);
      for (const [w, b] of valid.get(n)) for (const [key, slotState] of Object.entries(b.slots || {})) {
        const slot = +key;
        if (view.ownerOf(version, slot) !== w) continue;
        const before = roster.get(slot), due = pendingHits.get(slot) || new Map(), byShip = new Map();
        for (const [id, h] of due) {
          hits.set(id, h);
          if (h.worker !== w) cross++;
          if (!byShip.has(h.ship)) byShip.set(h.ship, []);
          byShip.get(h.ship).push(h.shot);
          const apps = appliedHits.get(id) || [];
          if (apps.length !== 1 || apps[0].tick !== n || apps[0].worker !== w || +apps[0].slot !== slot)
            v('8', n, w, 'ship ' + h.ship + ' expected shot ' + h.shot + ' once at tick ' + n + ' on ' + w + ', saw ' + apps.length + ' applications' + (apps.length ? ' at ' + apps.map(a => a.worker + '/' + a.tick).join(', ') : ''));
        }
        pendingHits.delete(slot);
        const now = new Map();
        function checkDamage(ship, damage) {
          const delta = damage - (before?.get(ship) || 0), shots = byShip.get(ship) || [], owed = shots.length * g('test.hitDamage');
          if (delta !== owed) {
            const why = delta < owed ? owed + ' was due: a hit was lost' : 'only ' + owed + ' was due from valid hits';
            v('8', n, w, 'ship ' + ship + ' took ' + delta + ' damage but ' + why + ' (shot ' + shots.join(', shot ') + ')');
          }
        }
        for (const sh of slotState.ships || []) { checkDamage(sh.id, sh.dmg); now.set(sh.id, sh.dmg); }
        // A ship removed after hits still has to account for its final damage.
        for (const e of b.events || []) if (e.slot === slot && e.kind === 'custody') checkDamage(e.ship, e.dmg);
        roster.set(slot, now);
      }
      function observe(w, slot, q) {
        if (q.landsAt !== n || !q.target) return;
        const { ship, slot: target } = q.target, id = q.id + '/' + ship;
        if (fencedAt(w, n)) { fencedShots.set(id, { w, n, ship }); return; }
        if (slot !== undefined && view.ownerOf(version, slot) !== w) return;
        // [OURS - gap-fill] A confirmed departure while a shot was in flight is a miss.
        // Missing roster evidence without that removal is a violation, even if recovery supplies the shot.
        const missingShooter = !roster.get(slot)?.has(q.shooter);
        const missingDefender = !roster.get(target)?.has(ship);
        if (!missingShooter && missingDefender && removes.get(ship) <= n && roster.has(target)) return;
        if (missingShooter || missingDefender) {
          if (!uncheckable.has(id)) {
            uncheckable.add(id);
            const reason = missingShooter ? 'shooter ' + q.shooter : 'defender ' + ship;
            v('8', n, w, 'ship ' + ship + ' expected shot ' + q.id + ', saw ' + (appliedHits.get(id)?.length || 0) +
              ' applications; hit could not be checked: missing roster for ' + reason);
          }
          return;
        }
        targets.add(ship); shooters.add(q.shooter);
        if (!pendingHits.has(target)) pendingHits.set(target, new Map());
        pendingHits.get(target).set(id, { shot: q.id, ship, slot: target, tick: n, worker: w });
      }
      for (const [w, b] of slices.get(n)) {
        const from = new Map();
        for (const [slot, s] of Object.entries(b.slots || {})) for (const sh of s.ships || []) from.set(sh.id, +slot);
        for (const q of b.projectiles || []) observe(w, from.get(q.shooter), q);
      }
      for (const w of Object.keys(view.record(version)?.workers || {}))
        for (const { slot, q } of recShots.get(w + '/' + n) || []) observe(w, slot, q);
    }
    invalidHits = fencedShots.size;
    for (const [id, apps] of appliedHits) {
      hitsApplied += apps.length;
      if (!hits.has(id)) v('8', apps[0].tick, apps[0].worker, 'unexpected shot/ship ' + id + ' was applied');
    }

    // Evidence for check 8: hits across a move or a kill.
    const handTicks = []; // { slot, tick }: where a slot changed hands (planned moves and crash takeovers)
    for (const m of moves) if (!m.pending) handTicks.push({ slot: m.slot, tick: m.tick });
    for (const t of takeovers) for (const s of t.slots) handTicks.push({ slot: s.slot, tick: t.fromTick });
    let hitsAcross = 0; for (const c of hits.values()) if (handTicks.some(h => h.slot === c.slot && c.tick >= h.tick - resumeMax - 1 && c.tick <= h.tick)) hitsAcross++;
    let atMoves = 0; // change packets, one-offs and inputs due within a tick of a hand-off, for a slot that changed hands: the "across a move" evidence
    for (const h of handTicks) {
      for (const p of packets.values()) if (p.slot === h.slot && Math.abs(p.applyAtTick - h.tick) <= 1) atMoves++;
      for (const o of oneoffs.values()) if (o.slot === h.slot && Math.abs(o.tick - h.tick) <= 1) atMoves++;
      for (const list of inputs.values()) for (const x of list) if (x.slot === h.slot && Math.abs(x.tick - h.tick) <= 1) atMoves++;
    }

    // check 9: a fenced worker's slice or recovery message is never used once the fence is in force
    const late = [];  // slices of a fenced worker above its lastGoodTick that reached the bus after the fence took effect
    for (const n of sliceTicks) for (const [w] of slices.get(n)) { const it = fencedAt(w, n); if (it && (sliceAt.get(w + '/' + n) === undefined ? lastTickSeen : sliceAt.get(w + '/' + n)) >= it.from) late.push({ worker: w, tick: n, at: sliceAt.get(w + '/' + n), L: it.L, from: it.from }); }
    const useBad = (what, by, w, t, at) => { const it = fencedAt(w, t); if (it && at >= it.from) v('9', at, by, what + ' used ' + w + '\'s slice of tick ' + t + ' at tick ' + at + ', but ' + w + ' was fenced from tick ' + it.from + ' with lastGoodTick ' + it.L); };
    for (const f of frames) useBad('egress frame: ' + f.by, f.by, f.worker, f.tick, f.at);
    for (const u of useds) useBad('worker ' + u.by + ' report:', u.by, u.worker, u.tick, u.at);
    for (const h of handoffs) { const it = fencedAt(h.fromWorker, h.fromTick); if (it && h.tick >= it.from) v('9', h.tick, h.worker, h.worker + ' loaded slot ' + h.slot + ' from ' + h.fromWorker + '\'s recovery message of tick ' + h.fromTick + ', but ' + h.fromWorker + ' was fenced with lastGoodTick ' + it.L); }
    for (const [id, f] of fencedShots) if (appliedHits.has(id) && !hits.has(id))
      v('9', f.n, f.w, 'shot ' + id + ' of fenced ' + f.w + ' (tick ' + f.n + ') was applied to ' + f.ship);
    const intervalsList = Array.from(intervals.values()).flat();

    // check 10: lasting entries. Each was committed when the conductor's announced lastGoodTick was at or above its tick.
    // A tick is good only when every expected gated member's ack for it was carried by the bus (HB 4.5; ARC-010). The conductor's lastGoodTick jumps over a tick closed by the
    // dead rule, so it is not enough on its own. Expected: the workers the tick's map version expects to ack, and the gated copies that acked the tick before (or this one).
    const goodTick = n => {
      const t = ticks.get(n), got = acks.get(n); if (!t || !got || !view.record(t.mapVersion)) return false;
      for (const w of Object.keys(view.record(t.mapVersion).workers || {})) if (view.expectedToAck(t.mapVersion, w) && !got.has('workers/' + w)) return false;
      const prev = acks.get(n - 1) || got;
      for (const k of prev) if (!k.startsWith('workers/') && !got.has(k)) return false;
      return true;
    };
    const goodCache = new Map(); const isGood = n => { if (!goodCache.has(n)) goodCache.set(n, goodTick(n)); return goodCache.get(n); };
    // An effect of a tick closed by the dead rule is lasting only for a worker still in good standing (the survivors' tick stands, HB 5.2); one made by the fenced worker above its lastGoodTick never is.
    for (const e of lasting) { // compared by the tick the entry and the commit carry, never by arrival order
      const known = ticks.get(e.seenTick), good = known ? known.lastGoodTick : undefined;
      if (good !== undefined && e.tick > good) v('10', e.tick, null, e.kind + ' ' + e.id + ' for tick ' + e.tick + ' was committed at tick ' + e.seenTick + ' when lastGoodTick was ' + good);
      else if (ticks.has(e.tick) && !isGood(e.tick) && fencedAt(e.worker, e.tick)) v('10', e.tick, e.worker || null, e.kind + ' ' + e.id + ' was committed for tick ' + e.tick + ' by ' + e.worker + ', which was fenced above its lastGoodTick, in a tick that was never good (not every gated ack for it was carried by the bus; the conductor\'s lastGoodTick jumped over it)');
    }

    // check 11: a gated copy killed
    const podKills = faults.filter(f => f.kind === 'pod-kill');
    const interval = n => (tickAt.has(n) && tickAt.has(n + 1) ? (tickAt.get(n + 1) - tickAt.get(n)) / tickMs - 1 : null);
    let stretch = 0, stretchAt = -1, normalWorst = 0, partsTaken = 0;
    for (const k of podKills) {
      // The kill can race the ack for the current tick. Match the first missing ack, not simply
      // the longest interval, and demand the actual expected set that the conductor timed out.
      const key = k.type + '/' + k.member;
      const death = gatedDeaths.find(d => d.role === k.type && d.member === k.member &&
        d.tick >= k.tick && d.tick <= k.tick + g('test.check11.windowTicks') &&
        d.expected.includes(k.member) && acks.get(d.tick - 1)?.has(key) && !acks.get(d.tick)?.has(key));
      if (!death) v('11', k.tick, k.member, 'no conductor dead event showing ' + key + ' was expected on its first missed tick');
      else if (!(interval(death.tick) > tol)) v('11', death.tick, k.member, 'no observed wait for ' + key + ' on the tick it missed');
      for (let n = k.tick; n <= k.tick + g('test.check11.windowTicks'); n++) { const x = interval(n); if (x !== null && x > stretch) { stretch = x; stretchAt = n; } }
      if (stretch > g('service.missTicksHandOut') + tol) v('11', stretchAt, k.member, 'tick ' + stretchAt + ' lasted ' + (stretch + 1).toFixed(1) + ' ticks after ' + k.member + ' was killed: a stretch of ' + stretch.toFixed(1) + ' ticks (limit ' + g('service.missTicksHandOut') + ')');
      if (stretchAt >= 0) for (let n = stretchAt + 1; n <= stretchAt + g('test.check11.normalTicks'); n++) {
        const x = interval(n); if (x === null) { v('11', n, k.member, 'missing tick interval after gated loss'); continue; } if (x > normalWorst) normalWorst = x;
        if (x > g('test.check11.normalToleranceTicks')) v('11', n, k.member, 'tick ' + n + ' lasted ' + (x + 1).toFixed(1) + ' ticks, after the stretch at ' + stretchAt + ': the world did not return to normal');
      }
      // Compare actual partition IDs, so an unrelated rebalance cannot satisfy the hand-out check.
      const events = podEvents.filter(e => e.type === k.type && e.partitions);
      const last = events.filter(e => e.pod === k.member && e.seenTick <= k.tick).at(-1);
      const taken = new Set();
      for (const e of events) if (e.pod !== k.member && e.seenTick > k.tick)
        for (const id of e.partitions) if (last?.partitions.includes(id)) taken.add(id);
      partsTaken += taken.size;
      if (!taken.size || taken.size !== last?.partitions.length)
        v('11', k.tick, k.member, 'only ' + taken.size + ' of ' + (last?.partitions.length || 0) + ' lost partitions observed on surviving copies');
    }

    // evidence: what was audited, so an empty run cannot pass
    const expectMoves = opts.expectMoves || expect.moves || 0, expectCrashes = expect.crashes || 0;
    const evidence = { acrossMoves: atMoves, ticks: auditTicks.length, moves: effective, movesPending: moves.length - effective, handoffs: handoffs.length, ships: adds.size,
      packets: packets.size, inputs: inputsAccepted, appliedInputTicks, oneoffs: oneoffs.size, bytesMax, bytesAvg: handoffs.length ? Math.round(bytesSum / handoffs.length) : 0, gapMax, shipTicks, shipsMax: shipMax,
      takeovers: takeovers.length, takeoverSlots: takeovers.reduce((a, t) => a + t.slots.length, 0), resumedSlots, resumeWorst, slowWorst: rnd(slowWorst), orphans: orphans.length, converted: converted.length,
      distinctTargets: targets.size, distinctShooters: shooters.size, hits: hits.size, hitsApplied, hitsCross: cross, hitsAcross, hitsInvalid: invalidHits, shipsChecked, frames: frames.length, lateSlices: late.length, usedReports: useds.length, fences: intervalsList.length,
      lasting: lasting.length, lastingKinds: Array.from(new Set(lasting.map(e => e.kind))).sort(), podKills: podKills.length, gatedDeaths: gatedDeaths.slice(),
      workerDeadTicks: g('tick.ack.deadTicks'), gatedDeadTicks: g('test.crashDeadTicks'), stretch: rnd(stretch), stretchAt, normalWorst: rnd(normalWorst), partitionsTaken: partsTaken, dupTicks };
    const needAcross = g('test.minAcrossMoves');
    const noAcross = (expectMoves > 0 || expectCrashes > 0) && atMoves < needAcross ? 'only ' + atMoves + ' packets, one-offs or inputs were due at a hand-off tick (test.minAcrossMoves ' + needAcross + ')' : null;
    const noMoves = expectMoves > 0 && effective < expectMoves ? 'only ' + effective + ' of ' + expectMoves + ' planned moves happened' : null;
    const mk = (id, threshold, observed, fail, evidenceProblem) => ({ id, name: CHECK_NAMES[id], threshold, observed, violations: counts[id], list: viol[id], evidenceProblem: evidenceProblem || null,
      na: false, pass: !fail && !evidenceProblem && counts[id] <= (id === '1' || id === '6' ? 0 : g('test.check' + id + '.maxViolations')) });
    // n/a (not applicable): the scenario plans nothing this check is about and nothing of the kind happened. Not a pass and not a failure: left out of the verdict.
    const na = (c, why) => { c.na = true; c.pass = false; c.observed = 'n/a (' + why + ')'; return c; };
    const nothingMoved = expectMoves === 0 && !moves.length && !handoffs.length;
    const quiet1 = expectMoves === 0 && !moves.length && !takeovers.length, quiet6 = expectMoves === 0 && !handoffs.length;
    const c5 = mk('5', 'resume <= ' + resumeMax + ' ticks after detection, slowdown <= ' + slowMax + ' ticks', takeovers.length + ' takeovers, ' + resumedSlots + ' slots resumed (longest ' + resumeWorst + ' ticks), world lost up to ' + evidence.slowWorst + ' ticks, ' + counts['5'] + ' violations', false,
      expectCrashes > 0 && takeovers.length < expectCrashes ? 'only ' + takeovers.length + ' of ' + expectCrashes + ' expected crash takeovers happened' : (expectCrashes > 0 && !resumedSlots ? 'no slot of a crashed worker was seen simulated again' : null));
    const c8 = mk('8', '0 lost or doubled', counts['8'] + ' violations; ' + hits.size + ' expected hits, ' + hitsApplied + ' applied (' + cross + ' cross-worker, ' + hitsAcross + ' across a move or kill), ' + invalidHits + ' fenced shots ignored, ' + shipsChecked + ' ships checked', false,
      hits.size < g('test.minHits') ? 'only ' + hits.size + ' valid hits (test.minHits ' + g('test.minHits') + ')' : (!cross ? 'no hit crossed workers' : ((expectMoves > 0 || expectCrashes > 0) && hitsAcross < g('test.minHitsAcross') ? 'only ' + hitsAcross + ' hits on a slot that changed hands within the hand-off window (test.minHitsAcross ' + g('test.minHitsAcross') + ')' : null)));
    const c9 = mk('9', '0 uses', counts['9'] + ' violations; ' + frames.length + ' frames and ' + useds.length + ' worker reports read, ' + late.length + ' late slices of fenced workers on the bus', false,
      !frames.length ? 'the egress probe sent no frame' : (expect.zombies && late.length < g('test.minZombieSlices') ? 'only ' + late.length + ' late slices of a fenced worker reached the bus (test.minZombieSlices ' + g('test.minZombieSlices') + ')' : null));
    const c10 = mk('10', '0 entries above lastGoodTick', counts['10'] + ' violations; ' + lasting.length + ' entries (' + evidence.lastingKinds.join(', ') + ')', false, lasting.length < g('test.minLasting') ? 'only ' + lasting.length + ' lasting entries were committed (test.minLasting ' + g('test.minLasting') + ')' : null);
    const c11 = mk('11', 'stretch <= ' + g('service.missTicksHandOut') + ' ticks, then normal', counts['11'] + ' violations; stretch ' + evidence.stretch + ' ticks at tick ' + stretchAt + ', then up to ' + evidence.normalWorst + '; ' + partsTaken + ' partitions handed to the other copy, ' + gatedDeaths.length + ' conductor dead events', false,
      !podKills.length ? 'no gated copy was killed' : (stretch <= tol ? 'the kill stretched no tick (the conductor did not wait for the killed copy)' : (!partsTaken ? 'no partition was handed to the other copy' : null)));
    const checks = {
      '1': (c => quiet1 && !c.violations ? na(c, 'the scenario plans no move') : c)(mk('1', 'gap <= ' + g('test.check1.maxGapTicks') + ' ticks, A at T-1, B at T', effective + ' moves, ' + counts['1'] + ' violations, longest gap ' + gapMax, false, noMoves)),
      '2': mk('2', '<= ' + g('test.check2.maxViolations') + ' violations', counts['2'] + ' violations in ' + auditTicks.length + ' ticks', false, auditTicks.length ? null : 'no slice was audited'),
      '3': mk('3', '<= ' + g('test.check3.maxViolations') + ' violations', counts['3'] + ' violations in ' + shipTicks + ' ticks, up to ' + shipMax + ' ships', false, shipTicks && adds.size ? null : 'no ship was admitted or audited'),
      '4': mk('4', '<= ' + g('test.check4.maxViolations') + ' lost or doubled', counts['4'] + ' violations; ' + packets.size + ' packets, ' + oneoffs.size + ' one-offs, ' + inputsAccepted + ' inputs, ' + atMoves + ' at hand-offs', false,
        !packets.size || !inputsAccepted || !oneoffs.size ? 'no packet, one-off or input was accepted' : noAcross),
      '5': (c => !expectCrashes && !takeovers.length ? na(c, 'the scenario plans no crash') : c)(c5),
      '6': (c => quiet6 && !c.violations && nothingMoved ? na(c, 'the scenario plans no move') : c)(mk('6', '<= ' + maxBytes + ' bytes per slot', handoffs.length + ' hand-offs, max ' + bytesMax + ' bytes, avg ' + evidence.bytesAvg, false, (expectMoves > 0 || expectCrashes > 0) && !handoffs.length ? 'no hand-off was recorded' : null)),
      '8': c8,
      '9': (c => !expect.zombies && !intervalsList.length && !c.violations ? na(c, 'nothing was fenced') : c)(c9),
      '10': c10,
      '11': (c => !expect.gatedKills && !podKills.length ? na(c, 'the scenario kills no gated copy') : c)(c11),
    };
    const facts = { ackers: n => Array.from(acks.get(n) || []).sort(), takeovers, orphans, converted, late, tickAt, dupTicks, faults: faults.slice(), kills: kills.slice(), podEvents: podEvents.slice(), ticksSeen: ticks.size, firstTick: ticks.size ? Math.min(...ticks.keys()) : -1, lastTick: lastTickSeen,
      missingTicks: (() => { const out = []; for (let n = ticks.size ? Math.min(...ticks.keys()) : 0; n <= lastTickSeen; n++) if (!tickAt.has(n)) out.push(n); return out; })() };
    return { checks, evidence, moves, handoffs: handoffs.slice(), facts, lastTick: lastSliceTick, pass: Object.values(checks).every(c => c.na || c.pass) && Object.values(checks).some(c => !c.na) };
  }
  function finish() { finished = evaluate(); return finished; }
  return { start, stop, finish, evaluate, packetSent, inputAccepted, oneoffAccepted, fault, gatedDead, view, lastTick: () => lastTickSeen, counts: () => ({ ticks: ticks.size, slices: slices.size, handoffs: handoffs.length }) };
}

module.exports = { createAuditor, CHECK_NAMES };
