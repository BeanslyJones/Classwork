// AMANN ASSAULT - build 81 (step 4B): the hand-off harness, the CONSUMER-SIDE FENCE.  [OURS - gap-fill; HB 7.7 (2) and HB 5.3 give the rule] A TEST TOOL: never shipped.
//
// HB 7.7: "readers ignore a section whose owner does not match the tick's version, and anything from a fenced worker after its lastGoodTick".
// One small rule shared by every harness reader of slices and recovery messages (virtual workers, the egress probe, the lasting-effects service):
//   fencedOut(worker, tick)        the newest map this reader knows lists `worker` as fenced and `tick` is above that worker's lastGoodTick
//   ownerOk(slot, tick, worker)    under the map version the tick named, `worker` owns `slot` (a version this reader cannot see yet is not judged: true)
// The AUDITOR does not use this file: it reads the same maps and applies its own copy of the rule (auditor.js), so a bug here cannot hide itself.
// A reader's test-only break hook (`ignoreFence`) makes both answers "fine", which is what a naive reader does.
'use strict';

function createFence(view, tickVersion, ignore) {
  const off = () => typeof ignore === 'function' && ignore();
  function fencedOut(worker, tick) {
    if (off()) return false;
    const rec = view.record(view.latestVersion()), w = rec && rec.workers && rec.workers[worker];
    return !!(w && w.state === 'fenced' && Number.isInteger(w.lastGoodTick) && tick > w.lastGoodTick);
  }
  function ownerOk(slot, tick, worker) {
    if (off()) return true;
    const v = tickVersion(tick) || view.versionAt(tick);
    if (!v || !view.record(v) || view.shardOf(v, slot) === null) return true;
    return view.ownerOf(v, slot) === worker;
  }
  return { fencedOut, ownerOk };
}

module.exports = { createFence };
