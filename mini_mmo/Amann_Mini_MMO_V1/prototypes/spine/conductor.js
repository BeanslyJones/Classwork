// AMANN ASSAULT - build 75 (step 3B): the NEW CONDUCTOR.  Fresh code next to the old conductors (they stay untouched and stay the default).
//
// THE CONDUCTOR DOES ONE JOB, NOTHING ELSE (CORE_RULES CR-1, owner rule, frozen):
//   1. start each tick: publish { tick, mapVersion, lastGoodTick } on the tick-start subject, on a drift-free timer;
//   2. collect the acks of the tick-gated roles only (setting tick.gatedRoles: workers, collision, visibility), one wildcard subscription;
//   3. when a worker misses tick.ack.deadTicks ticks, copy the coordinator's takeover list into the shard map (compare-and-set), or
//      mark the shard `orphaned` when every target is dead. It NEVER chooses a worker. The missed tick is not re-run (ARC-076 A).
//   4. standby (X-01, ARC-004): a passive copy that only watches the tick-start subject and the lease key until the active one's
//      lease runs out; then it takes the lease and carries on from the last tick it saw.
// NOT here: placing slots, starting services, computing takeover lists, health judgement, money, validation, game logic. This file
// imports nothing but spine/maps.js (conductor.test.js checks that).
//
// Subjects (STEP3_PROPOSALS s3 table; unqualified, the bus adds the spine prefix):
//   combat.sync.tick                      conductor -> every gated role (and the passive standby). Envelope body { tick, mapVersion, lastGoodTick }
//   combat.sync.ack.<role>.<member>       gated member -> conductor (one wildcard combat.sync.ack.>). Envelope tick = the tick acked, body {}
//   coord.service.<type>.<copy>          membership only for live, non-worker gated copies (PRC-017, build 83)
//   The proposals table shows only combat.sync.ack.worker.<w>; the other roles use the same shape [OURS - gap-fill]. The role token
//   is the role name from tick.gatedRoles, except `workers` -> `worker` (the table's spelling) [OURS - gap-fill].
//   KV conductor lease (setting conductor.leaseBucket, key conductor.leaseKey)   { holder, tick, lastGoodTick, renewedAt }   [OURS - gap-fill]
//
// How the tick runs (ARC-076, MassDrift "slow it down, do not skip"): tick N+1 starts when tick N has every expected ack, or when the
// dead-worker rule fires (a member still silent tick.ack.deadTicks tick lengths after the start of N). Start times are planned
// (planned + tick.ms), never "now + interval", so the timer does not drift; a late tick moves the plan to "now" (no catch-up, MD).
// lastGoodTick (ARC-010): a tick is good when every expected gated member has acked it. A tick closed by the dead rule is settled but
// not good; the next fully acked tick becomes good and lastGoodTick jumps over it (HB 5.2: "N-1 stays the newest good tick until N+1 is good").
'use strict';
const { createMaps } = require('./maps.js');

const TICK_SUBJECT = 'combat.sync.tick';
const ACK_BASE = 'combat.sync.ack';
const WORKERS = 'workers';
const ROLE_TOKEN = { [WORKERS]: 'worker' };
const ACK_STATES = ['live', 'warming', 'draining'];   // a worker in one of these states is expected to ack
const TARGET_STATES = ACK_STATES.concat('spare');     // and may receive shards (HB 5.1: the warm spare is first on the list)
const roleToken = role => ROLE_TOKEN[role] || role;
const MEMBER_RE = /^[A-Za-z0-9_-]+$/;
const ackSubject = (role, member) => {
  if (!MEMBER_RE.test(String(member))) { const e = new Error('Bad member id (letters, digits, _ and - only): ' + member); e.code = 'BAD_MEMBER'; throw e; }
  return ACK_BASE + '.' + roleToken(role) + '.' + member;
};
const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };
const clock = () => performance.now();

function createConductor(opts) {
  opts = opts || {};
  const bus = opts.bus;
  if (!bus) throw fail('NO_BUS', 'createConductor needs { bus } (a spine bus)');
  const get = bus.setting;
  const maps = opts.maps || createMaps({ bus });
  const id = opts.id || 'conductor#1';
  const hooks = opts.hooks || {};   // TESTS ONLY: beforeMapWrite(info) runs between the read and the compare-and-set
  const emit = (type, data) => { if (typeof opts.onEvent === 'function') { try { opts.onEvent(type, data || {}); } catch (_) {} } };
  const metrics = { ticks: 0, deadMembers: 0, shardsMoved: 0, shardsOrphaned: 0, staleRetries: 0, stretchAlarms: 0, lateAcks: 0, promotions: 0 };

  let mode = opts.role === 'standby' ? 'standby' : 'idle'; // idle | active | standby | stopped
  const gatedRoles = String(get('tick.gatedRoles')).split(',').map(s => s.trim()).filter(Boolean);
  const roleOfToken = new Map(gatedRoles.map(r => [roleToken(r), r]));
  const tickMs = get('tick.ms');
  let tick = -1, lastGood = -1, planned = 0, cur = null, loopDone = Promise.resolve();
  let cancelDelay = null, chain = Promise.resolve();
  const dead = new Map();          // 'role/member' -> { version }
  const stops = [];                // unsubscribe and stop functions
  let known = [];                  // newest shard-map records seen: { revision, version, fromTick, map }
  let leaseKv = null, leaseRev = 0;
  let standby = null;              // { seenTick, seenGood, seenAt, leaseRevision, timer }

  // ---- shard map cache (watched, not read inside the tick) ----
  function addKnown(revision, map) {
    if (!map || known.some(k => k.revision >= revision)) return;
    known.push({ revision, version: map.version, fromTick: map.fromTick || 0, map });
  }
  function mapFor(n) { // the newest version whose fromTick is at or before n (HB 3.3); older ones are dropped
    let idx = -1;
    for (let i = known.length - 1; i >= 0; i--) if (known[i].fromTick <= n) { idx = i; break; }
    if (idx < 0) idx = 0;
    if (idx > 0) known = known.slice(idx);
    return known.length ? known[0] : null;
  }
  const latestMap = () => known.length ? known[known.length - 1].map : null;
  async function watchMaps() {
    const k = await bus.kv(get('shardmap.bucket'), { history: get('shardmap.history'), replicas: get('shardmap.replicas'), storage: get('streams.storage') });
    const first = await maps.getShardMap(); if (first) addKnown(first.revision, first.map);
    stops.push(await k.watch('shards', r => { if (r.operation === 'PUT') addKnown(r.revision, r.value); }));
  }

  // ---- who is expected to ack ----
  const key = (role, member) => role + '/' + member;
  function workerRoster() {
    const map = latestMap(); if (!map) return [];
    const owners = new Set(Object.values(map.shards || {}).map(s => s.owner));
    return Object.keys(map.workers || {}).filter(w => ACK_STATES.includes(map.workers[w].state) || (owners.has(w) && map.workers[w].state !== 'fenced'));
  }
  // [OURS - gap-fill] Each tick snapshots this roster once. A live heartbeat can re-admit a dead
  // service, but a delayed ack cannot. Workers still come exclusively from the shard map.
  const services = new Map(gatedRoles.filter(r => r !== WORKERS && opts.roster?.[r] === undefined).map(r => [r, new Set()]));
  function onService(env, subject) {
    if (hooks.ignoreHeartbeats) return; // test-only G.4
    const { service, copyId, state } = env.body || {};
    const live = services.get(service);
    if (!live || typeof copyId !== 'string' || !MEMBER_RE.test(copyId) || subject !== 'coord.service.' + service + '.' + copyId) return;
    if (state === 'stopped') live.delete(copyId);
    if (state !== 'live') return;
    live.add(copyId);
    if (dead.delete(key(service, copyId))) emit('revived', { role: service, member: copyId });
  }
  function rosterFor(role) {
    const given = opts.roster && opts.roster[role];
    const list = given !== undefined ? (typeof given === 'function' ? given() : given) : (role === WORKERS ? workerRoster() : Array.from(services.get(role)));
    const map = latestMap();
    return list.filter(m => {
      const d = dead.get(key(role, m)); if (!d) return true;
      if (role === WORKERS && map && map.workers && map.workers[m] && TARGET_STATES.includes(map.workers[m].state) && map.version > d.version) { dead.delete(key(role, m)); return true; } // back, with a newer map
      return false;
    });
  }
  const expectedNow = () => new Map(gatedRoles.map(r => [r, new Set(rosterFor(r))]));
  function complete(t) { for (const [r, set] of t.expected) { const a = t.acked.get(r); for (const m of set) if (!a.has(m)) return false; } return true; }

  // ---- acks (one wildcard subscription) ----
  function onAck(env, subject) {
    const rest = subject.slice(ACK_BASE.length + 1).split('.');
    if (rest.length !== 2) return;
    const role = roleOfToken.get(rest[0]), member = rest[1];
    if (!role) return;
    if (role !== WORKERS && !services.has(role) && dead.delete(key(role, member))) emit('revived', { role, member });
    if (!cur || env.tick !== cur.n || !cur.expected.get(role).has(member)) { metrics.lateAcks++; return; }
    cur.acked.get(role).add(member);
    if (cur.resolve && complete(cur)) cur.resolve('all');
  }

  // ---- crash takeover: copy the coordinator's list, never choose ----
  async function reassign(deadWorkers, n) {
    const attempts = get('conductor.casAttempts');
    for (let a = 0; a < attempts; a++) {
      const read = await maps.getShardMap(); if (!read) return null;
      const map = JSON.parse(JSON.stringify(read.map)); // plain data, safe to edit
      const gone = id2 => dead.has(key(WORKERS, id2)) || !map.workers[id2] || !TARGET_STATES.includes(map.workers[id2].state);
      let moved = 0, orphaned = 0, fenced = 0;
      for (const sid of Object.keys(map.shards)) {
        const s = map.shards[sid];
        if (!deadWorkers.includes(s.owner) || s.orphaned) continue;
        const target = (map.takeover[sid] || []).find(w => w !== s.owner && !gone(w));
        if (target) { map.shards[sid] = Object.assign({}, s, { owner: target, prevOwner: s.owner, handedAt: n + 1 }); moved++; }
        else { map.shards[sid] = Object.assign({}, s, { orphaned: true, prevOwner: s.owner, handedAt: n + 1 }); orphaned++; }
      }
      for (const w of deadWorkers) if (map.workers[w] && map.workers[w].state !== 'fenced') { map.workers[w] = Object.assign({}, map.workers[w], { state: 'fenced', lastGoodTick: lastGood }); fenced++; }
      if (!moved && !orphaned && !fenced) return { version: read.map.version, moved, orphaned, written: false };
      map.fromTick = n + 1;
      if (hooks.beforeMapWrite) await hooks.beforeMapWrite({ attempt: a, revision: read.revision, tick: n });
      try {
        const w = await maps.setShardMap(map, { expectRevision: read.revision });
        addKnown(w.revision, w.map);
        metrics.shardsMoved += moved; metrics.shardsOrphaned += orphaned;
        for (const x of deadWorkers) { const d = dead.get(key(WORKERS, x)); if (d) d.version = w.map.version; }
        emit('takeover', { tick: n, dead: deadWorkers, moved, orphaned, mapVersion: w.map.version });
        return { version: w.map.version, moved, orphaned, written: true };
      } catch (e) {
        if (e.code !== 'STALE_REVISION') throw e;
        metrics.staleRetries++; emit('stale', { tick: n, attempt: a }); // someone else changed the map: loop re-reads and works from the new one
      }
    }
    emit('takeoverGaveUp', { tick: n, dead: deadWorkers });
    return null;
  }

  // ---- the tick ----
  const delay = ms => new Promise(res => { const t = setTimeout(res, ms); cancelDelay = () => { clearTimeout(t); res(); }; });
  async function runTick() {
    const n = tick + 1; tick = n;
    const startedAt = clock();
    const entry = mapFor(n);
    const t = { n, startedAt, expected: expectedNow(), acked: new Map(gatedRoles.map(r => [r, new Set()])), resolve: null };
    cur = t;
    bus.publish(TICK_SUBJECT, bus.envelope({ id: 'tick-' + n, source: id, tick: n, body: { tick: n, mapVersion: entry ? entry.version : 0, lastGoodTick: lastGood } }));
    metrics.ticks++;
    renewLease(n, lastGood);
    // [OURS - gap-fill] By default every role uses tick.ack.deadTicks. The harness can keep
    // its longer worker GC allowance while exercising the production timeout for gated pods.
    // Retiring a missing copy never releases a different role before its own deadline.
    const workerLimit = get('tick.ack.deadTicks'), serviceLimit = opts.gatedDeadTicks ?? workerLimit;
    const missing = [];
    while (!complete(t)) {
      let limit = Infinity;
      for (const [role, set] of t.expected) {
        if (set.size > t.acked.get(role).size) limit = Math.min(limit, role === WORKERS ? workerLimit : serviceLimit);
      }
      const outcome = await new Promise(res => {
        const left = startedAt + limit * tickMs - clock();
        const timer = setTimeout(() => res('deadline'), Math.max(0, left));
        t.resolve = o => { clearTimeout(timer); res(o); };
      });
      t.resolve = null;
      if (outcome === 'stopped' || mode !== 'active') return;
      if (outcome === 'all') break;
      for (const [role, set] of t.expected) {
        if ((role === WORKERS ? workerLimit : serviceLimit) > limit) continue;
        for (const member of set) {
          if (t.acked.get(role).has(member)) continue;
          missing.push({ role, member });
          dead.set(key(role, member), { version: latestMap()?.version || 0 });
          services.get(role)?.delete(member);
          metrics.deadMembers++;
          emit('dead', { tick: n, role, member, expected: Array.from(set), deadlineTicks: limit });
        }
        // The role's window is over. It cannot block a later deadline or retroactively make this tick good.
        set.clear();
      }
    }
    if (!missing.length) lastGood = n;
    else {
      const deadWorkers = missing.filter(x => x.role === WORKERS).map(x => x.member);
      if (deadWorkers.length) await reassign(deadWorkers, n);
    }
    const now = clock();
    if (now - startedAt > get('tick.maxStretchTicks') * tickMs) { metrics.stretchAlarms++; emit('stretch', { tick: n, ms: now - startedAt }); }
    planned = Math.max(planned + tickMs, now); // drift-free from the plan; a late tick does not make up time
  }
  async function loop() {
    planned = clock();
    while (mode === 'active') {
      const wait = planned - clock();
      if (wait > 0) await delay(wait);
      if (mode !== 'active') break;
      try { await runTick(); } catch (e) { emit('error', { error: e }); console.error('conductor tick error:', e); await delay(tickMs); }
    }
  }

  // ---- lease (X-01): one active conductor ----
  async function openLease() {
    if (!leaseKv) leaseKv = await bus.kv(get('conductor.leaseBucket'), { history: 1, replicas: get('streams.replicas'), storage: get('streams.storage') });
    return leaseKv;
  }
  const leaseRecord = (n, good) => ({ holder: id, tick: n, lastGoodTick: good, renewedAt: Date.now() });
  async function take(expectRevision, n, good) { // compare-and-set on the lease; 0 = create
    const k = await openLease(), rec = leaseRecord(n, good);
    leaseRev = expectRevision === 0 ? await k.create(get('conductor.leaseKey'), rec) : await k.update(get('conductor.leaseKey'), rec, expectRevision);
  }
  function renewLease(n, good) { // each tick; not on the tick's critical path. A rejected renewal means someone else holds the lease: step down.
    chain = chain.then(async () => {
      if (mode !== 'active') return;
      try { leaseRev = await leaseKv.update(get('conductor.leaseKey'), leaseRecord(n, good), leaseRev); }
      catch (e) { if (e.code === 'STALE_REVISION') { emit('leaseLost', { tick: n }); await stop(); } else emit('error', { error: e }); }
    });
  }
  async function activeStartLease() { // a fresh active start: take a free lease, our own, or one that stays unrenewed for leaseMs
    const k = await openLease(), kk = get('conductor.leaseKey');
    let r = await k.get(kk);
    if (!r) { try { await take(0, -1, -1); return { tick: -1, lastGoodTick: -1 }; } catch (e) { if (e.code !== 'STALE_REVISION') throw e; r = await k.get(kk); } }
    if (r.value.holder !== id) {
      await new Promise(res => setTimeout(res, get('conductor.leaseMs')));
      const again = await k.get(kk);
      if (!again || again.revision !== r.revision) throw fail('LEASE_HELD', 'Another conductor holds the lease and is renewing it: ' + (again ? again.value.holder : 'gone'));
      r = again;
    }
    await take(r.revision, r.value.tick, r.value.lastGoodTick);
    return r.value;
  }

  // ---- start, standby, stop ----
  async function activate(prev) {
    tick = Math.max(tick, prev.tick); lastGood = Math.max(lastGood, prev.lastGoodTick);
    mode = 'active';
    await watchMaps();
    stops.push(bus.subscribe(ACK_BASE + '.>', onAck));
    if (services.size) stops.push(bus.subscribe('coord.service.*.*', onService));
    loopDone = loop();
    emit('active', { tick, lastGoodTick: lastGood });
  }
  async function startStandby() {
    const k = await openLease(), kk = get('conductor.leaseKey');
    standby = { seenTick: -1, seenGood: -1, seenAt: clock(), leaseRevision: 0, leaseTick: -1, leaseGood: -1, timer: null };
    stops.push(bus.subscribe(TICK_SUBJECT, env => { // the tick start is the only thing the standby listens to besides the lease
      if (env.body && Number.isInteger(env.body.tick) && env.body.tick > standby.seenTick) { standby.seenTick = env.body.tick; standby.seenGood = Math.max(standby.seenGood, env.body.lastGoodTick); }
      standby.seenAt = clock();
    }));
    stops.push(await k.watch(kk, r => {
      if (r.operation !== 'PUT') return;
      standby.leaseRevision = r.revision; standby.seenAt = clock();
      standby.leaseTick = r.value.tick; standby.leaseGood = r.value.lastGoodTick;
    }));
    const check = async () => {
      standby.timer = null; if (mode !== 'standby') return;
      const left = standby.seenAt + get('conductor.leaseMs') - clock();
      if (left > 0) { standby.timer = setTimeout(check, left); return; }
      try { await take(standby.leaseRevision, Math.max(standby.seenTick, standby.leaseTick), Math.max(standby.seenGood, standby.leaseGood)); }
      catch (e) { if (e.code !== 'STALE_REVISION') throw e; standby.seenAt = clock(); standby.timer = setTimeout(check, get('conductor.leaseMs')); return; } // someone else got there first
      const prev = { tick: Math.max(standby.seenTick, standby.leaseTick), lastGoodTick: Math.max(standby.seenGood, standby.leaseGood) };
      metrics.promotions++; emit('promoted', prev);
      while (stops.length) { try { await stops.pop()(); } catch (_) {} }
      await activate(prev);
    };
    standby.timer = setTimeout(check, get('conductor.leaseMs'));
  }
  async function start() {
    if (mode === 'standby') return startStandby();
    if (mode !== 'idle') throw fail('BAD_STATE', 'Conductor already started or stopped');
    const prev = await activeStartLease();
    await activate(prev);
  }
  async function stop() { // a crash-like stop: the lease is left as it is, so a standby takes over after leaseMs
    mode = 'stopped';
    if (standby && standby.timer) clearTimeout(standby.timer);
    if (cur && cur.resolve) cur.resolve('stopped');
    if (cancelDelay) cancelDelay();
    while (stops.length) { try { await stops.pop()(); } catch (_) {} }
    await loopDone.catch(() => {});
  }

  return {
    start, stop, metrics: () => Object.assign({}, metrics),
    status: () => ({ mode, tick, lastGoodTick: lastGood, mapVersion: latestMap() ? latestMap().version : 0, dead: [...dead.keys()] }),
    lastGoodTick: () => lastGood, currentTick: () => tick,
  };
}

module.exports = { createConductor, TICK_SUBJECT, ACK_BASE, ackSubject, roleToken };
