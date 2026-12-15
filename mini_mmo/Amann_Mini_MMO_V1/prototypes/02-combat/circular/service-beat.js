'use strict';
const C = require('../../shared/constants.js');
// Build 66 (section 9.3): the service table. Every process publishes a heartbeat about once a second on circular.v1.service.<role>.<n>
//   {role, n, pid, uptimeS, cpuPct, rssMB, lastTick, msPerTick, lastError, at}
// roles: conductor, worker, cargo, journal, recorder, gateway, weather. n is the instance number (worker: the shard).
// The conductor collects them (createServiceTable) and adds `services: [...]` to sim.perf, each row with ageMs and, when its heartbeat is
// more than 3 s old (or never came, for a role the conductor started itself), missing: true. Subjects have no NATS prefix here: the bus adds it.
const SUBJECT = (role, n) => `circular.v1.service.${role}.${n}`;
const ALL = 'circular.v1.service.>';
const ROLE_ORDER = ['conductor', 'worker', 'cargo', 'journal', 'recorder', 'gateway', 'weather'];
const STALE_MS = require('../../shared/setting-defaults.js').get('heartbeat.staleMs.table');
const num = (v, d = 1) => Number.isFinite(Number(v)) && v !== null && v !== undefined ? +Number(v).toFixed(d) : null;

// state(): optional {lastTick, msPerTick, lastError}. Returns stop().
function startHeartbeat({bus, role, n = 0, state = () => ({}), everyMs = C.HEARTBEAT_MS}) {
  const born = Date.now();
  let cpu = process.cpuUsage(), at = process.hrtime.bigint();
  const beat = () => {
    try {
      const now = process.hrtime.bigint(), usage = process.cpuUsage(), secs = Math.max(0.001, Number(now - at) / 1e9);
      const cpuPct = ((usage.user - cpu.user) + (usage.system - cpu.system)) / (secs * 1e6) * 100; // percent of one core
      cpu = usage; at = now;
      let s = {}; try { s = state() || {}; } catch (e) { s = {lastError: 'state: ' + (e.code || e.message)}; }
      bus.publish(SUBJECT(role, n), {role, n, pid: process.pid, uptimeS: Math.round((Date.now() - born) / 1000), cpuPct: num(cpuPct), rssMB: num(process.memoryUsage().rss / 1048576),
        lastTick: Number.isInteger(s.lastTick) ? s.lastTick : null, msPerTick: num(s.msPerTick, 2), lastError: s.lastError ? String(s.lastError).slice(0, 200) : null, at: Date.now()});
    } catch { /* a heartbeat must never take a process down */ }
  };
  const timer = setInterval(beat, everyMs); timer.unref(); beat();
  return () => clearInterval(timer);
}

// expected(): [{role, n}] the conductor knows it started. now/staleMs are parameters so a check can run in a fraction of a second.
function createServiceTable({bus, expected = () => [], staleMs = STALE_MS, now = Date.now}) {
  const seen = new Map();
  const off = bus.subscribe(ALL, m => {
    if (!m || typeof m.role !== 'string' || !Number.isInteger(m.n) || m.n < 0) return;
    seen.set(m.role + '.' + m.n, {m, at: now()});
  });
  const rank = r => { const i = ROLE_ORDER.indexOf(r); return i < 0 ? ROLE_ORDER.length : i; };
  function snapshot() {
    const t = now(), rows = [], have = new Set();
    for (const [key, {m, at}] of seen) {
      const ageMs = t - at; have.add(key);
      rows.push({role: m.role, n: m.n, pid: m.pid ?? null, uptimeS: m.uptimeS ?? null, cpuPct: m.cpuPct ?? null, rssMB: m.rssMB ?? null, lastTick: m.lastTick ?? null,
        msPerTick: m.msPerTick ?? null, lastError: m.lastError ?? null, at: m.at ?? null, ageMs, ...(ageMs > staleMs ? {missing: true} : {})});
    }
    for (const {role, n} of expected()) if (!have.has(role + '.' + n)) rows.push({role, n, pid: null, uptimeS: null, cpuPct: null, rssMB: null, lastTick: null, msPerTick: null, lastError: null, at: null, ageMs: null, missing: true});
    return rows.sort((a, b) => rank(a.role) - rank(b.role) || a.role.localeCompare(b.role) || a.n - b.n);
  }
  return {snapshot, missing: () => snapshot().filter(r => r.missing).map(r => r.role + '.' + r.n), close: off};
}
module.exports = {SUBJECT, ALL, ROLE_ORDER, STALE_MS, startHeartbeat, createServiceTable};
