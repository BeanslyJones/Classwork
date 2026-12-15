'use strict';
// Build R1: the recorder's store (docs/RECORDER_LEDGER_DESIGN_2026-12-07.md, section 3.2).
// Keeps, off the conductor's tick path:
//   - an input log: one small record per committed tick (commands, input hashes);
//   - restore points: every worker's checkpoint slice, once per AMANN_RECORDER_EVERY_TICKS, newest AMANN_RECORDER_KEEP kept.
// A restore point is usable only when the conductor's committed tick record names it, every worker's slice is present,
// each slice's hash matches the one the conductor recorded, and each slice passes the checks below.
// Writes are batched (one transaction per flush) with synchronous=NORMAL: losing the last flush is acceptable here.
// Value (credits, cargo, holds, crystals, parts, planet items) is never kept here; that is the ledger's job.
const {DatabaseSync} = require('node:sqlite');
const {performance} = require('node:perf_hooks');
const P = require('./protocol');
const {WORKER_COUNT, SHARDS} = require('./scale');
const {restoreCheckpoint} = require('./checkpoint');
const deployment = require('./deployment');

// The per-slice checks the conductor runs today in coordinator.js validateCheckpoints, without the frame comparison
// (the recorder has no frames). In R2 the conductor's copy is removed and this becomes the only one.
function checkSlice(checkpoint, {settings, roundId, tick, shard}) {
  P.assert(checkpoint && P.canonical(checkpoint.cursor) === P.canonical({roundId, tick, shard, count: WORKER_COUNT}), 'CHECKPOINT_CURSOR_MISMATCH');
  const sim = restoreCheckpoint(checkpoint); // also checks the hash, schema and build
  P.assert(sim.tick === tick && sim.shardConfig.shard === shard && sim.shardConfig.count === WORKER_COUNT, 'CHECKPOINT_CURSOR_MISMATCH');
  const roster = deployment.manifest(settings, roundId);
  P.assert(sim.units.length === roster.length && sim.units.every((u, i) => u.id === roster[i].id && u.owner === roster[i].owner && u.cls === roster[i].cls && sim.shardOwns(u.id) === (roster[i].worker === shard)), 'CHECKPOINT_ROSTER_MISMATCH'); // build 73: matched by ship id
  if (settings.deployment) deployment.validate(sim, settings, roundId);
  P.assert(sim.projectiles.filter(x => x.active).every(x => x.i % WORKER_COUNT === shard), 'PROJECTILE_OWNER_MISMATCH');
}

function openRecorder(file, {keep = 5, sliceWaitMs = 5000, now = () => Date.now()} = {}) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;
    CREATE TABLE IF NOT EXISTS rec_ticks (round TEXT NOT NULL, tick INTEGER NOT NULL, epoch INTEGER NOT NULL, record TEXT NOT NULL, PRIMARY KEY(round,tick));
    CREATE TABLE IF NOT EXISTS rec_points2 (round TEXT NOT NULL, tick INTEGER NOT NULL, epoch INTEGER NOT NULL, settings TEXT NOT NULL, hashes TEXT NOT NULL, state TEXT NOT NULL, verified INTEGER NOT NULL, error TEXT, PRIMARY KEY(round,tick));
    CREATE TABLE IF NOT EXISTS rec_slices (round TEXT NOT NULL, tick INTEGER NOT NULL, shard INTEGER NOT NULL, body TEXT NOT NULL, PRIMARY KEY(round,tick,shard));
    CREATE TABLE IF NOT EXISTS rec_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  const getMeta = k => { const r = db.prepare('SELECT value FROM rec_meta WHERE key=?').get(k); return r ? r.value : null; };
  let epoch = Number(getMeta('epoch')) || 0, truncate = null;
  const pendingTicks = [], waiting = new Map(), slices = new Map();   // waiting: restore points still missing slices
  const stats = {ticksIn: 0, slicesIn: 0, slicesUnmatched: 0, refusedStale: 0, verified: 0, failed: 0, missing: 0, lastError: null,
    flushMsLast: 0, flushMsMax: 0, verifyMsLast: 0, verifyMsMax: 0, newestTick: null, newestRound: null};
  const sliceKey = (round, tick, shard) => round + ':' + tick + ':' + shard;

  // The conductor's committed tick. Fencing: a record from an older authority epoch is refused.
  function acceptTick(record, senderEpoch) {
    P.integer(senderEpoch, 1);
    if (senderEpoch < epoch) { stats.refusedStale++; P.assert(false, 'STALE_EPOCH'); }
    if (senderEpoch > epoch) {
      epoch = senderEpoch; db.prepare('INSERT INTO rec_meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run('epoch', String(epoch));
      // A new authority (a restart or a restore) continues from this tick. Anything recorded at or after it belongs to the
      // old timeline: drop it, so the input log and the restore points never mix two timelines.
      truncate = {round: record && record.roundId, tick: record && record.tick};
      for (const [k, s] of slices) if (s.round === truncate.round && s.tick >= truncate.tick) slices.delete(k);
      for (const [k, p] of waiting) if (p.record.roundId === truncate.round && p.record.tick >= truncate.tick) waiting.delete(k);
      for (let i = pendingTicks.length - 1; i >= 0; i--) if (pendingTicks[i].record.roundId === truncate.round && pendingTicks[i].record.tick >= truncate.tick) pendingTicks.splice(i, 1);
    }
    P.exact(record, ['v', 'roundId', 'tick', 'commands', 'inputHashes', 'point']);
    P.assert(record.v === 1); P.integer(record.tick, 1); P.assert(Array.isArray(record.commands) && Array.isArray(record.inputHashes));
    if (record.point !== null) { P.exact(record.point, ['hashes', 'settings', 'state']); P.exact(record.point.state, ['global', 'deferred']); P.assert(Array.isArray(record.point.hashes) && record.point.hashes.length === WORKER_COUNT, 'INVALID_CHECKPOINT_SET'); }
    pendingTicks.push({epoch, record});
    stats.ticksIn++; stats.newestTick = record.tick; stats.newestRound = record.roundId;
    return {tick: record.tick};
  }
  // A worker's slice. Unauthenticated on the bus, so it is trusted only if its hash equals the conductor's record.
  function acceptSlice(m) {
    if (!m || typeof m !== 'object' || !m.checkpoint || !Number.isInteger(m.tick) || !Number.isInteger(m.shard) || typeof m.roundId !== 'string') return;
    stats.slicesIn++;
    slices.set(sliceKey(m.roundId, m.tick, m.shard), {checkpoint: m.checkpoint, round: m.roundId, tick: m.tick, at: now()});
  }

  function tryPoint(p) {
    const {roundId, tick, point} = p.record;
    const got = SHARDS.map(s => slices.get(sliceKey(roundId, tick, s)));
    if (got.some(x => !x)) return false;
    const t0 = performance.now(); let error = null;
    try {
      SHARDS.forEach(shard => {
        P.assert(got[shard].checkpoint.dataHash === point.hashes[shard], 'SLICE_HASH_MISMATCH');
        checkSlice(got[shard].checkpoint, {settings: point.settings, roundId, tick, shard});
      });
    } catch (e) { error = e.code || e.message; }
    const ms = performance.now() - t0; stats.verifyMsLast = +ms.toFixed(2); stats.verifyMsMax = Math.max(stats.verifyMsMax, stats.verifyMsLast);
    db.prepare('INSERT OR REPLACE INTO rec_points2 VALUES(?,?,?,?,?,?,?,?)').run(roundId, tick, p.epoch, JSON.stringify(point.settings), JSON.stringify(point.hashes), JSON.stringify(point.state), error ? 0 : 1, error);
    if (!error) for (const shard of SHARDS) db.prepare('INSERT OR REPLACE INTO rec_slices VALUES(?,?,?,?)').run(roundId, tick, shard, JSON.stringify(got[shard].checkpoint));
    if (error) { stats.failed++; stats.lastError = {tick, error}; } else stats.verified++;
    for (const s of SHARDS) slices.delete(sliceKey(roundId, tick, s));
    return true;
  }

  function prune() {
    // Keep the newest KEEP verified points; keep the input log back to the oldest of them (replay starts from a point).
    const kept = db.prepare('SELECT round,tick FROM rec_points2 WHERE verified=1 ORDER BY rowid DESC LIMIT ?').all(keep);
    if (kept.length < keep) return;
    const oldest = kept[kept.length - 1];
    db.prepare('DELETE FROM rec_slices WHERE round<>? OR tick<?').run(oldest.round, oldest.tick);
    db.prepare('DELETE FROM rec_points2 WHERE round<>? OR tick<?').run(oldest.round, oldest.tick);
    db.prepare('DELETE FROM rec_ticks WHERE round<>? OR tick<?').run(oldest.round, oldest.tick);
  }

  function flush() {
    const t0 = performance.now();
    const batch = pendingTicks.splice(0);
    db.exec('BEGIN');
    try {
      if (truncate) {
        for (const t of ['rec_ticks', 'rec_points2', 'rec_slices']) db.prepare(`DELETE FROM ${t} WHERE round=? AND tick>=?`).run(truncate.round, truncate.tick);
        truncate = null;
      }
      const ins = db.prepare('INSERT OR REPLACE INTO rec_ticks VALUES(?,?,?,?)');
      for (const p of batch) {
        ins.run(p.record.roundId, p.record.tick, p.epoch, JSON.stringify({commands: p.record.commands, inputHashes: p.record.inputHashes}));
        if (p.record.point) waiting.set(p.record.roundId + ':' + p.record.tick, {...p, since: now()});
      }
      for (const [k, p] of waiting) {
        if (tryPoint(p)) waiting.delete(k);
        else if (now() - p.since > sliceWaitMs) { waiting.delete(k); stats.missing++; stats.lastError = {tick: p.record.tick, error: 'SLICE_MISSING'}; }
      }
      // Slices that no committed tick ever named (rolled-back attempts) are dropped after the wait.
      for (const [k, s] of slices) if (now() - s.at > sliceWaitMs) { slices.delete(k); stats.slicesUnmatched++; }
      prune();
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); pendingTicks.unshift(...batch); throw e; }
    stats.flushMsLast = +(performance.now() - t0).toFixed(2); stats.flushMsMax = Math.max(stats.flushMsMax, stats.flushMsLast);
    return status();
  }

  function restorePoint() {
    const r = db.prepare('SELECT round,tick,epoch FROM rec_points2 WHERE verified=1 ORDER BY rowid DESC LIMIT 1').get();
    return r ? {roundId: r.round, tick: r.tick, epoch: r.epoch} : null;
  }
  function status() {
    const point = restorePoint();
    return {...stats, epoch, pendingTicks: pendingTicks.length, waitingPoints: waiting.size, heldSlices: slices.size, restorePoint: point,
      pointAgeTicks: point && stats.newestTick !== null && point.roundId === stats.newestRound ? stats.newestTick - point.tick : null,
      points: db.prepare('SELECT COUNT(*) n FROM rec_points2 WHERE verified=1').get().n};
  }
  return {acceptTick, acceptSlice, flush, restorePoint, status, close: () => db.close()};
}
// Build 63 (R3): read the newest checked restore point of a round for recovery. Read-only; the recorder may be running.
// Returns null when there is none yet (the round restarts from tick 0).
function readRestorePoint(file, roundId) {
  if (!require('node:fs').existsSync(file)) return null;
  const db = new DatabaseSync(file);
  try {
    const has = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='rec_points2'").get();
    if (!has) return null;
    const r = db.prepare('SELECT tick,settings,hashes,state FROM rec_points2 WHERE round=? AND verified=1 ORDER BY tick DESC LIMIT 1').get(roundId);
    if (!r) return null;
    const hashes = JSON.parse(r.hashes), state = JSON.parse(r.state);
    const checkpoints = SHARDS.map(shard => {
      const row = db.prepare('SELECT body FROM rec_slices WHERE round=? AND tick=? AND shard=?').get(roundId, r.tick, shard);
      P.assert(row, 'RESTORE_POINT_INCOMPLETE');
      const c = JSON.parse(row.body); P.assert(c.dataHash === hashes[shard], 'SLICE_HASH_MISMATCH'); return c;
    });
    return {roundId, tick: r.tick, settings: JSON.parse(r.settings), global: state.global, deferred: state.deferred, checkpoints};
  } finally { db.close(); }
}
module.exports = {openRecorder, checkSlice, readRestorePoint};
