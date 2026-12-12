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
// A check with nothing to audit FAILS (no ships, no packets, no one-offs, a planned move that never happened, no hand-off bytes, too little traffic at the
// hand-off ticks: test.minAcrossMoves). Only checks 1 and 6 of a scenario that plans NO move and saw none are shown as n/a (not applicable): not a pass, not a failure.
// Violations are recorded with the tick and the worker; the count is complete, the list is cut at test.violationListMax.
//
//   const a = createAuditor({ bus, expectMoves });  await a.start();  a.packetSent({...}) ...;  const report = a.finish();  await a.stop();
'use strict';
const { createMapView } = require('./map-view.js');
const { TICK_SUBJECT } = require('../spine/conductor.js');
const { SLICE_SUBJECT, HANDOFF_SUBJECT } = require('./virtual-worker.js');

const CHECK_NAMES = {
  '1': 'A planned move completes within one tick boundary',
  '2': 'No slot owned by two workers in the same tick',
  '3': 'No ship lost',
  '4': 'No accepted input or change packet lost',
  '6': 'Bytes moved per hand-off',
};
const CHECK_IDS = Object.keys(CHECK_NAMES);
const sorted = list => list.slice().sort((a, b) => a - b);

function createAuditor(opts) {
  const bus = opts.bus, g = bus.setting;
  const view = createMapView({ bus, onShards: rec => { if (!versionSeen.has(rec.version)) versionSeen.set(rec.version, lastTickSeen); } });
  const versionSeen = new Map();      // map version -> the tick the auditor had last seen when the version reached it
  const ticks = new Map();            // tick -> { mapVersion, lastGoodTick }
  const slices = new Map();           // tick -> Map(worker -> slice body)
  const packets = new Map();          // id -> { id, slot, ship, applyAtTick, kind }
  const inputs = new Map();           // ship -> [{ seq, tick }]
  const oneoffs = new Map();          // id -> { slot, ship, tick }
  const handoffs = [];                // events from the workers: { worker, slot, tick, bytes, ... }
  const unsub = [];
  let lastTickSeen = -1, lastSliceTick = -1, finished = null;

  async function start() {
    await view.start();
    unsub.push(bus.subscribe(TICK_SUBJECT, env => {
      const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
      lastTickSeen = Math.max(lastTickSeen, b.tick); if (!ticks.has(b.tick)) ticks.set(b.tick, { mapVersion: b.mapVersion, lastGoodTick: b.lastGoodTick });
    }));
    unsub.push(bus.subscribe(SLICE_SUBJECT + '.>', env => {
      const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
      let m = slices.get(b.tick); if (!m) slices.set(b.tick, m = new Map());
      m.set(b.worker, b); if (b.tick > lastSliceTick) lastSliceTick = b.tick;
    }));
    unsub.push(bus.subscribe(HANDOFF_SUBJECT, env => { if (env.body) handoffs.push(env.body); }));
  }
  async function stop() { while (unsub.length) { try { unsub.pop()(); } catch (_) {} } await view.stop(); }

  // ---- what the traffic tells the auditor (after the write succeeded) ----
  function packetSent(p) { packets.set(p.id, { id: p.id, slot: p.slot, ship: p.ship, applyAtTick: p.applyAtTick, kind: p.kind, sentAt: lastTickSeen }); }
  function inputAccepted(i) { let l = inputs.get(i.ship); if (!l) inputs.set(i.ship, l = []); l.push({ seq: i.seq, tick: lastTickSeen, slot: i.slot }); }
  function oneoffAccepted(o) { oneoffs.set(o.id, { slot: o.slot, ship: o.ship, tick: lastTickSeen }); }

  // ---- the checks ----
  function evaluate() {
    const deadline = g('test.auditDeadlineTicks'), listMax = g('test.violationListMax');
    const sliceTicks = sorted(Array.from(slices.keys()));
    const lastAudit = lastSliceTick - 1; // the newest tick may still be missing slices
    const auditTicks = sliceTicks.filter(n => n <= lastAudit);
    const viol = {}, counts = {};
    for (const id of CHECK_IDS) { viol[id] = []; counts[id] = 0; }
    const v = (check, tick, worker, what) => { counts[check]++; if (viol[check].length < listMax) viol[check].push({ check, tick, worker: worker || null, what }); };
    const inSlice = (n, w, slot) => { const s = slices.get(n); const b = s && s.get(w); return !!(b && b.slots && b.slots[slot]); };
    const anywhere = (n, slot) => { const s = slices.get(n); if (!s) return false; for (const b of s.values()) if (b.slots && b.slots[slot]) return true; return false; };

    // check 2: owners per tick
    for (const n of auditTicks) {
      const bySlot = new Map(), t = ticks.get(n);
      for (const [w, b] of slices.get(n)) for (const slot of Object.keys(b.slots || {})) { if (!bySlot.has(slot)) bySlot.set(slot, []); bySlot.get(slot).push(w); }
      for (const [slot, ws] of bySlot) {
        if (ws.length > 1) v('2', n, ws.join('+'), 'slot ' + slot + ' is in the slices of ' + ws.join(' and '));
        const ver = t ? t.mapVersion : 0, owner = ver ? view.ownerOf(ver, +slot) : null;
        if (ws.length === 1 && owner && ws[0] !== owner) v('2', n, ws[0], 'slot ' + slot + ' simulated by ' + ws[0] + ' but map version ' + ver + ' gives it to ' + owner);
      }
    }

    // check 1: planned moves, read from the map versions
    const moves = [], versions = view.versions();
    for (let i = 1; i < versions.length; i++) {
      const prev = versions[i - 1], cur = versions[i], rec = view.record(cur);
      let T = null; for (const n of sorted(Array.from(ticks.keys()))) if (ticks.get(n).mapVersion >= cur) { T = n; break; }
      for (let slot = 0; slot < g('slots.count'); slot++) {
        const a = view.ownerOf(prev, slot), b = view.ownerOf(cur, slot);
        if (!a || !b || a === b) continue;
        const wa = rec.workers && rec.workers[a];
        if (wa && wa.state === 'fenced') continue; // a crash takeover, not a planned move (build 81)
        moves.push({ slot, from: a, to: b, version: cur, tick: T, writtenAtTick: versionSeen.get(cur) });
      }
    }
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

    // check 3: ship count, every tick
    const adds = new Map(), removes = new Map();
    for (const p of packets.values()) {
      if (p.kind === 'add-ship') adds.set(p.ship, Math.min(adds.has(p.ship) ? adds.get(p.ship) : Infinity, p.applyAtTick));
      else if (p.kind === 'remove-ship') removes.set(p.ship, p.applyAtTick);
    }
    const firstAdd = adds.size ? Math.min(...adds.values()) : Infinity;
    let shipTicks = 0, shipMax = 0;
    for (const n of auditTicks) {
      if (n < firstAdd) continue;
      const present = new Map(), t = ticks.get(n);
      for (const [w, b] of slices.get(n)) for (const [slot, s] of Object.entries(b.slots || {})) for (const sh of s.ships || []) {
        if (present.has(sh.id)) v('3', n, w, 'ship ' + sh.id + ' is in two slots/slices (' + present.get(sh.id).worker + ' and ' + w + ')'); else present.set(sh.id, { worker: w, slot });
      }
      let want = 0;
      for (const [ship, at] of adds) {
        if (at > n || (removes.has(ship) && removes.get(ship) <= n)) continue;
        want++;
        if (!present.has(ship)) { const slot = packetSlot(ship), owner = t && t.mapVersion && slot !== null ? view.ownerOf(t.mapVersion, slot) : null; v('3', n, owner, 'ship ' + ship + ' (slot ' + slot + ') is in no slice'); }
      }
      for (const [ship, at] of present) { const a = adds.get(ship); if (a === undefined || a > n || (removes.has(ship) && removes.get(ship) <= n)) v('3', n, at.worker, 'ship ' + ship + ' is in a slice but admission has not added it or has removed it'); }
      shipTicks++; if (want > shipMax) shipMax = want;
    }
    function packetSlot(ship) { for (const p of packets.values()) if (p.ship === ship && p.kind === 'add-ship') return p.slot; return null; }

    // check 4: packets, one-offs, level inputs
    const appliedP = new Map(), appliedO = new Map(), seqAt = new Map();
    for (const n of auditTicks) for (const [w, b] of slices.get(n)) for (const [slot, a] of Object.entries(((b.audit || {}).slots) || {})) {
      for (const pid of a.applied || []) { if (!appliedP.has(pid)) appliedP.set(pid, []); appliedP.get(pid).push({ tick: n, worker: w, slot }); }
      for (const oid of a.oneoffs || []) { if (!appliedO.has(oid)) appliedO.set(oid, []); appliedO.get(oid).push({ tick: n, worker: w, slot }); }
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
        const key = n + '/' + ship, here = Array.from(slices.get(n).values()).some(b => Object.values(b.slots || {}).some(s => (s.ships || []).some(x => x.id === ship)));
        if (!here) continue;
        const applied = seqAt.get(key) || 0;
        if (applied) appliedInputTicks++;
        let due = 0; for (const x of list) if (x.tick + deadline <= n && x.seq > due) due = x.seq;
        if (applied < due && !flagged.has('lost')) { flagged.add('lost'); v('4', n, null, 'level input seq ' + due + ' of ship ' + ship + ' not applied by tick ' + n + ' (applied ' + applied + ')'); }
        if (applied && !known.has(applied) && !flagged.has('phantom')) { flagged.add('phantom'); v('4', n, null, 'ship ' + ship + ' applied input seq ' + applied + ' that was never accepted'); }
      }
    }

    // check 6: bytes per hand-off, and a recorded hand-off for every planned move
    const maxBytes = g('test.handoffMaxBytesPerSlot');
    let bytesMax = 0, bytesSum = 0;
    for (const h of handoffs) { bytesSum += h.bytes; if (h.bytes > bytesMax) bytesMax = h.bytes; if (h.bytes > maxBytes) v('6', h.tick, h.worker, 'slot ' + h.slot + ' moved ' + h.bytes + ' bytes (limit ' + maxBytes + ')'); }
    for (const m of moves) if (!m.pending && !handoffs.some(h => h.slot === m.slot && h.worker === m.to && h.tick >= m.tick - 1)) v('6', m.tick, m.to, 'no hand-off bytes recorded for slot ' + m.slot + ' (planned move to ' + m.to + ')');

    // evidence: what was audited, so an empty run cannot pass
    let atMoves = 0; // change packets and one-offs due within a tick of a hand-off, for a slot that moved: the "across a move" evidence
    for (const m of moves) {
      if (m.pending) continue;
      for (const p of packets.values()) if (p.slot === m.slot && Math.abs(p.applyAtTick - m.tick) <= 1) atMoves++;
      for (const o of oneoffs.values()) if (o.slot === m.slot && Math.abs(o.tick - m.tick) <= 1) atMoves++;
      for (const list of inputs.values()) for (const x of list) if (x.slot === m.slot && Math.abs(x.tick - m.tick) <= 1) atMoves++;
    }
    const expectMoves = opts.expectMoves || 0, evidence = { acrossMoves: atMoves, ticks: auditTicks.length, moves: effective, movesPending: moves.length - effective, handoffs: handoffs.length, ships: adds.size,
      packets: packets.size, inputs: inputsAccepted, appliedInputTicks, oneoffs: oneoffs.size, bytesMax, bytesAvg: handoffs.length ? Math.round(bytesSum / handoffs.length) : 0, gapMax, shipTicks, shipsMax: shipMax };
    const needAcross = g('test.minAcrossMoves');
    const noAcross = expectMoves > 0 && atMoves < needAcross ? 'only ' + atMoves + ' packets, one-offs or inputs were due at a hand-off tick (test.minAcrossMoves ' + needAcross + ')' : null;
    const noMoves = expectMoves > 0 && effective < expectMoves ? 'only ' + effective + ' of ' + expectMoves + ' planned moves happened' : null;
    const mk = (id, threshold, observed, fail, evidenceProblem) => ({ id, name: CHECK_NAMES[id], threshold, observed, violations: counts[id], list: viol[id], evidenceProblem: evidenceProblem || null,
      na: false, pass: !fail && !evidenceProblem && counts[id] <= (id === '1' || id === '6' ? 0 : g('test.check' + id + '.maxViolations')) });
    // n/a (not applicable): the scenario plans no move and none happened, so checks 1 and 6 have nothing to audit. Not a pass and not a failure: left out of the verdict.
    const nothingMoved = expectMoves === 0 && !moves.length && !handoffs.length;
    const na = c => { c.na = true; c.pass = false; c.observed = 'n/a (the scenario plans no move)'; return c; };
    const checks = {
      '1': (c => nothingMoved && !c.violations ? na(c) : c)(mk('1', 'gap <= ' + g('test.check1.maxGapTicks') + ' ticks, A at T-1, B at T', effective + ' moves, ' + counts['1'] + ' violations, longest gap ' + gapMax, false, noMoves)),
      '2': mk('2', '<= ' + g('test.check2.maxViolations') + ' violations', counts['2'] + ' violations in ' + auditTicks.length + ' ticks', false, auditTicks.length ? null : 'no slice was audited'),
      '3': mk('3', '<= ' + g('test.check3.maxViolations') + ' violations', counts['3'] + ' violations in ' + shipTicks + ' ticks, up to ' + shipMax + ' ships', false, shipTicks && adds.size ? null : 'no ship was admitted or audited'),
      '4': mk('4', '<= ' + g('test.check4.maxViolations') + ' lost or doubled', counts['4'] + ' violations; ' + packets.size + ' packets, ' + oneoffs.size + ' one-offs, ' + inputsAccepted + ' inputs, ' + atMoves + ' at hand-offs', false,
        !packets.size || !inputsAccepted || !oneoffs.size ? 'no packet, one-off or input was accepted' : noAcross),
      '6': (c => nothingMoved && !c.violations ? na(c) : c)(mk('6', '<= ' + maxBytes + ' bytes per slot', handoffs.length + ' hand-offs, max ' + bytesMax + ' bytes, avg ' + evidence.bytesAvg, false, expectMoves > 0 && !handoffs.length ? 'no hand-off was recorded' : null)),
    };
        return { checks, evidence, moves, handoffs: handoffs.slice(), lastTick: lastSliceTick, pass: Object.values(checks).every(c => c.na || c.pass) && Object.values(checks).some(c => !c.na) };
  }
  function finish() { finished = evaluate(); return finished; }
  return { start, stop, finish, evaluate, packetSent, inputAccepted, oneoffAccepted, view, lastTick: () => lastTickSeen, counts: () => ({ ticks: ticks.size, slices: slices.size, handoffs: handoffs.length }) };
}

module.exports = { createAuditor, CHECK_NAMES };
