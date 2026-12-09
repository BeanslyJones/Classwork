// Build 65 check (seconds, in-process, no NATS): node m65check.cjs <new tree root> <baseline tree root>
//   (0) m1check (the build 64 check) still passes with AMANN_SETTLE=tick, run as a child process;
//   (1) AMANN_SETTLE=point, conductor tick and clock tick: value is conserved, the economy at every restore-point tick equals the tick
//       mode's (quantities and statuses; revision counters differ by design), the frames (everything but the mining block) equal the
//       tick mode's, and value transactions fall to about one per restore point plus one per discrete event;
//   (2) a scripted dock (tick T) and re-deploy (tick T+1) of a rook that is mining: the tally is settled first as its own attempt, then
//       the dock as a second attempt (2 transactions on tick T), and the contact of the deploy tick is not dropped;
//   (3) clock mode only sends the economy when it changed: tick messages and combat.economy messages;
//   (4) the real gateway (server.js) builds frame.mining itself from combat.slice.* and the latest economy; its snapshots equal the
//       conductor-mode point frames' (client-visible, after the private split);
//   (5) a silent worker fails a clock tick with a mining tally waiting: recovery drops the tally (never settles it before rewinding), value is conserved, the clock resumes.
process.env.AMANN_RECORDER = 'on'; process.env.AMANN_RECORDER_EVERY_TICKS = process.env.AMANN_RECORDER_EVERY_TICKS || '5';
process.env.AMANN_FRAME_CHECK_EVERY = '0'; // the injected frames below are not the workers' own, so the frame-against-checkpoint comparison is off
process.env.AMANN_ACK_TIMEOUT_MS = '400'; process.env.CIRCULAR_DURABLE = '1'; process.env.AMANN_TICK = 'clock';
const path = require('path'), fs = require('fs'), os = require('os'), assert = require('assert'), cp = require('child_process');
const NEW = path.resolve(process.argv[2]), OLD = path.resolve(process.argv[3]);
const circ = r => path.join(r, 'prototypes/02-combat/circular');
const TICKS = +(process.env.M65_TICKS || 60), PILOTS = +(process.env.M65_PILOTS || 2);
const settings = {mode: 'circular', seed: 73, dropSeats: Array.from({length: PILOTS}, (_, i) => i), radiation: 'uniform-matched-v1', deployment: {version: 1, rooksPerPilot: 3, unload: 'timed'}, mining: {version: 1}};
const ROUND = 'm65check-round-0001';
const S = {role: 'supervisor', senderId: 'S', authorityEpoch: 0};
const wire = v => JSON.parse(JSON.stringify(v, (k, x) => /AtMs$/.test(k) ? undefined : x));
const noRev = v => JSON.parse(JSON.stringify(v, (k, x) => /AtMs$|^revision$/.test(k) ? undefined : x)); // revision counters count transactions, which differ by design
const stripMining = f => { const {mining, ...rest} = wire(f); return rest; };

// Loads the game code of `root` afresh with AMANN_SETTLE set (the setting is read once per module instance).
function load(root, settle) {
  process.env.AMANN_SETTLE = settle;
  const prefix = path.join(root, 'prototypes') + path.sep;
  for (const k of Object.keys(require.cache)) if (k.startsWith(prefix)) delete require.cache[k];
  return n => require(path.join(circ(root), n));
}
// One world: its own data directory, cargo store, journal, recorder and coordinator. inject: {T, uid} scripts a dock of one ship at tick T.
function world(root, mode, settle, inject) {
  const M = load(root, settle);
  const {openCargoStore} = M('cargo-store'), {openJournal} = M('journal'), {createCoordinator} = M('coordinator'), {createWorkerRuntime} = M('worker-runtime');
  const {openRecorder} = M('recorder'), REC = M('recorder-config'), {SHARDS, WORKER_COUNT} = M('scale'), P = M('protocol'), mining = M('mining');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm65-' + mode + '-' + settle + '-'));
  const store = openCargoStore(path.join(dir, 'cargo.sqlite')), rec = openRecorder(path.join(dir, 'recorder.sqlite'), {keep: 3});
  const journal = openJournal(path.join(dir, 'journal.sqlite'));
  let epoch = 1;
  const runtimes = SHARDS.map(shard => createWorkerRuntime({shard}));
  const ctx = () => ({role: 'conductor', senderId: 'C', authorityEpoch: epoch});
  // Cross-worker damage claims at two fixed ticks (as m1check does), so the hit path is part of the comparison.
  for (const [from, to, tick] of [[0, WORKER_COUNT - 1, 10], [WORKER_COUNT - 1, 0, 30]]) if (from !== to) {
    const orig = runtimes[from].calculate;
    runtimes[from].calculate = m => { const r = orig(m); if (r.ok && m.key.tick === tick) r.result.frame.claims.push({kind: 'damage', tick, target: to * 4, owner: from, projectile: 0, gen: 0, damage: 9}); return r; };
  }
  // Scripted mining and dock (the same in every world; the workers themselves are untouched, so every world sees the same physics):
  // from tick 6 to 36 each pilot's first rook (unit pilot*4+1) reports one more unit of contact with its first crystal per tick, so a
  // tally is always waiting. At tick inject.T the frame says that rook of pilot 0 is aboard (a dock, and no contact); from T+1 the worker's
  // own frames say alive again, which is a deploy of the hold, in a tick that also has a contact on the hold that is still ABOARD.
  for (const shard of SHARDS) {
    const orig = runtimes[shard].calculate;
    runtimes[shard].calculate = m => {
      const r = orig(m);
      if (r.ok) {
        const f = r.result.frame, t = m.key.tick;
        const ship = id => f.deployment.ships.find(s => s.id === id);
        if (t >= 6 && t <= 36) for (const p of settings.dropSeats) { const unit = p * 4 + 1, s = ship(unit); if (s && s.state === 'alive') f.mining = {...f.mining, contacts: [...f.mining.contacts, {unit, crystalId: `${ROUND}:crystal:natural:${p}:0`, requested: 1}]}; }
        if (inject && t === inject.T) { const s = ship(1); if (s) { f.deployment = {...f.deployment, ships: f.deployment.ships.map(x => x === s ? {...x, state: 'aboard'} : x)}; f.mining = {...f.mining, contacts: f.mining.contacts.filter(c => c.unit !== 1)}; } }
      }
      return r;
    };
  }
  const cargo = {bootstrap: f => store.bootstrap(f, S), snapshot: q => store.snapshot(q, ctx()), prepare: t => store.prepare(t, ctx()), decide: d => store.decide(d, ctx())};
  const offer = (s, r) => { const c = r && r.ok && r.result.checkpoint; if (c && REC.isPoint(c.cursor.tick)) rec.acceptSlice({roundId: c.cursor.roundId, tick: c.cursor.tick, shard: s, checkpoint: c}); };
  // The effects the conductor computed per tick (a spy on the shared function; mining.js itself is untouched).
  const kinds = new Map(), origEffects = mining.effects;
  mining.effects = (frames, key, economy) => { const out = origEffects(frames, key, economy); if (!kinds.has(key.tick)) kinds.set(key.tick, out.map(e => ({kind: e.kind, uid: e.order.shipUid, holdId: e.holdId}))); return out; };
  let bus = null, clock = null, workers = null, trust = null, requestWorker;
  const traffic = [], ticksSent = [];
  if (mode === 'clock') {
    const {createBus} = require(path.join(root, 'prototypes/shared/bus.js'));
    const {createClockWorker} = M('clock-worker'), {createClockConductor} = M('clock-conductor'), T = M('tick-config');
    bus = createBus(); trust = {C: {role: 'conductor', token: 'c'.repeat(40)}};
    workers = SHARDS.map(shard => createClockWorker({bus, shard, runtime: runtimes[shard], trust, offerSlice: r => offer(shard, r)}));
    clock = createClockConductor({bus, auth: () => ({senderId: 'C', token: trust.C.token, authorityEpoch: epoch}), timeoutMs: 400});
    requestWorker = async (s, m, p) => workers[s].runtime[m](p);
    bus.subscribe(T.SUBJECTS.slices, m => traffic.push(['slice', m]));
    bus.subscribe(T.SUBJECTS.economy, m => traffic.push(['economy', m]));
    bus.subscribe(T.SUBJECTS.tick, w => { if (w.payload.phase === 'apply') ticksSent.push(w.payload); });
  } else requestWorker = async (s, m, p) => runtimes[s][m](p);
  const c = createCoordinator({directory: dir, journal, cargo, requestWorker, ...(clock ? {clock} : {}),
    onCommitted: ({p, commands}) => rec.acceptTick({v: 1, roundId: p.roundId, tick: p.tick, commands: commands.map(x => JSON.parse(x.record)), inputHashes: p.inputHashes, point: REC.isPoint(p.tick) ? {hashes: p.checkpoints.map(x => x.dataHash), settings: p.settings, state: {global: p.global, deferred: p.deferred}} : null}, epoch),
    onEpochChange: async next => { const cur = store.health(S).result.authority.epoch; for (let e = cur + 1; e <= next; e++) assert.equal(store.activate({v: 1, partitionId: 'cargo-1', senderId: 'C', previousEpoch: e - 1, newEpoch: e}, S).ok, true); epoch = next; }});
  const {DatabaseSync} = require('node:sqlite'); const d = new DatabaseSync(path.join(dir, 'coordinator.sqlite'));
  d.prepare('INSERT INTO world VALUES(1,?)').run(P.canonical({roundId: ROUND, settings: wire(settings), tick: 0, global: [], deferred: [], checkpoints: SHARDS.map(() => null)})); d.close();
  const qty = kind => c.current().economy.assets.filter(x => x.kind === kind).reduce((n, x) => n + x.quantity, 0);
  return {c, dir, store, rec, journal, REC, M, kinds, traffic, ticksSent, runtimes, workers, clock, bus, trust, offer, WORKER_COUNT, SHARDS,
    total: () => qty('hold') + qty('crystal'), holds: () => qty('hold'),
    close() { try { c.close(); journal.close(); store.close(); rec.close(); clock?.close(); workers?.forEach(w => w.close()); } catch {} fs.rmSync(dir, {recursive: true, force: true}); }};
}
async function drive(w, n, hook) {
  const out = [];
  await w.c.start(wire(settings));
  for (let i = 0; i < n; i++) {
    if (i % 4 === 0) settings.dropSeats.forEach(p => { try { w.c.enqueue({type: 'order', unit: p * 4 + 1 + (i / 4 % 3 | 0), angle: ((i * 7919 + p * 104729) % 6283) / 1000, ctl: p, team: p & 1}); } catch {} });
    settings.dropSeats.forEach(p => { if (i === 3 + p) w.c.enqueue({type: 'mineToggle', unit: p * 4 + 1, enabled: true, ctl: p, team: p & 1}); });
    const r = await w.c.step({seats: settings.dropSeats}), tick = w.c.currentTick();
    await w.c.valueIdle(); // build 66: the value queue runs after the tick returns; let it finish before the economy and the metrics are read
    out.push({tick, frame: r, economy: w.c.current().economy, timing: w.c.lastStepMetrics(), tally: w.c.lastStepMetrics().mineTally});
    if (hook) await hook(i, out[out.length - 1]);
  }
  w.rec.flush();
  return out;
}
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
(async () => {
  const t0 = Date.now(), results = [];
  // (0) the build 64 check, with AMANN_SETTLE=tick
  const m1 = path.join(__dirname, 'm1check.cjs');
  const m1out = cp.execFileSync(process.execPath, [m1, NEW, OLD], {env: {...process.env, AMANN_SETTLE: 'tick', AMANN_TICK: 'clock'}, encoding: 'utf8', timeout: 60000});
  assert.ok(/PASS in \d+ ms/.test(m1out), 'm1check did not pass:\n' + m1out);
  console.log('(0) m1check with AMANN_SETTLE=tick: ' + m1out.trim().split('\n').pop());

  const pick = {T: +(process.env.M65_DOCK || 17)}, REF = world(NEW, 'conductor', 'tick'); const EVERY = REF.REC.EVERY, isPoint = REF.REC.isPoint; REF.close();
  assert.ok(pick.T % EVERY !== 0 && (pick.T + 1) % EVERY !== 0 && pick.T > 8, 'the scripted dock tick must be away from restore points');

  // the four worlds, all with the scripted dock (so the references see it too)
  const tickC = world(NEW, 'conductor', 'tick', pick), tickK = world(NEW, 'clock', 'tick', pick);
  const ptC = world(NEW, 'conductor', 'point', pick), ptK = world(NEW, 'clock', 'point', pick);
  const A = await drive(tickC, TICKS), B = await drive(tickK, TICKS), C = await drive(ptC, TICKS), D = await drive(ptK, TICKS);
  const initial = tickC.total();

  // (1) conservation, restore-point economies, frames, transaction counts
  const {mergeFrame} = ptK.M('slice-merge');
  const sliceFrames = (w, tick) => { const at = new Map(); for (const [kind, m] of w.traffic) if (kind === 'slice' && m.tick === tick) at.set(m.shard, m); return mergeFrame(w.SHARDS.map(s => at.get(s)), settings); };
  let pointsChecked = 0, mismatchedFrames = 0;
  for (let i = 0; i < TICKS; i++) {
    for (const x of [A, B, C, D]) assert.equal(x[i].tick, A[i].tick);
    for (const x of [A, B, C, D]) { const tot = x[i].economy.assets.filter(a => a.kind === 'hold' || a.kind === 'crystal').reduce((n, a) => n + a.quantity, 0); assert.equal(tot, initial, 'value changed at tick ' + x[i].tick); }
    assert.deepStrictEqual(stripMining(sliceFrames(tickK, i)), stripMining(A[i].frame), 'tick mode: clock frame differs from the conductor frame (tick ' + (i + 1) + ')');
    if (isPoint(A[i].tick)) {
      assert.deepStrictEqual(noRev(C[i].economy), noRev(A[i].economy), 'conductor tick: point economy differs from tick economy at restore point ' + A[i].tick);
      assert.deepStrictEqual(noRev(D[i].economy), noRev(A[i].economy), 'clock tick: point economy differs from tick economy at restore point ' + A[i].tick);
      pointsChecked++;
    }
    // the physics does not depend on the economy being a second old here: frames without the mining block are the same
    assert.deepStrictEqual(stripMining(C[i].frame), stripMining(A[i].frame), 'point-mode conductor frame differs from tick mode at tick ' + (i + 1));
    assert.deepStrictEqual(stripMining(sliceFrames(ptK, i)), stripMining(A[i].frame), 'point-mode clock frame differs from tick mode at tick ' + (i + 1));
  }
  const txTick = sum(A, x => x.timing.valueTx), txPoint = sum(C, x => x.timing.valueTx), txPointK = sum(D, x => x.timing.valueTx);
  const mineTicks = [...tickC.kinds.entries()].filter(([, v]) => v.some(e => e.kind === 'mine')).length;
  const discrete = [...tickC.kinds.entries()].filter(([, v]) => v.some(e => e.kind !== 'mine')).length;
  const points = Math.floor(TICKS / EVERY);
  assert.equal(txPoint, txPointK, 'conductor and clock tick count different value transactions');
  assert.ok(txPoint < txTick, `point mode did not cut value transactions (${txPoint} vs ${txTick})`);
  assert.ok(txPoint <= points + 3 * discrete, `too many value transactions in point mode: ${txPoint} > ${points} points + 3 x ${discrete} discrete ticks`);
  console.log(`(1) ${TICKS} ticks, ${ptK.WORKER_COUNT} workers, ${PILOTS} pilots, restore point every ${EVERY} ticks: total value ${initial} conserved at every tick in all four worlds; economy equal to tick mode at ${pointsChecked} restore points (conductor and clock tick, revision counters aside); frames without the mining block equal tick mode's on all ${TICKS} ticks`);
  console.log(`    value transactions: tick mode ${txTick} (${mineTicks} ticks with a mining contact), point mode ${txPoint} = about ${points} restore points + ${discrete} discrete-event ticks; max tally ${Math.max(...C.map(x => x.timing.mineTally))}, dropped ${sum(C, x => x.timing.miningDropped)}`);

  // (2) the scripted dock
  const at = i => C[i], T = pick.T; // C[i] is the step of key tick i
  assert.equal(at(T).timing.valueTx, 2, `dock tick ${T}: expected the tally and the dock as 2 transactions, got ${at(T).timing.valueTx}`);
  assert.ok(C[T - 1].tally > 0, 'no tally was waiting when the dock came');
  assert.equal(at(T).timing.mineTally, 0, 'the tally was not emptied by the settlement before the dock');
  assert.equal(sum(C, x => x.timing.miningDropped), 0, 'mining was dropped');
  const holdAfterDock = noRev(C[T].economy).assets.find(a => a.assetId === `${ROUND}:hold:1`);
  console.log(`(2) rook of unit 1 docked at tick ${T} with a tally of ${C[T - 1].tally} waiting: tick ${T} ran 2 transactions (tally first, then the dock), hold ${holdAfterDock.status}; re-deploy at tick ${T + 1} ran ${at(T + 1).timing.valueTx} transaction(s); nothing dropped; economies equal tick mode's at every restore point`);

  // (3) economy traffic in clock mode
  const tickMsgs = ptK.ticksSent, withEconomy = tickMsgs.filter(m => m.economy).length, econMsgs = ptK.traffic.filter(([k]) => k === 'economy').length;
  const changes = D.filter(x => x.timing.valueTx > 0).length;
  assert.equal(tickMsgs.length, TICKS); assert.ok(tickMsgs[0].economy && tickMsgs[0].resume, 'the first tick message must carry the economy and the resume block');
  assert.equal(withEconomy, 1 + D.slice(0, TICKS - 1).filter(x => x.timing.valueTx > 0).length, 'tick messages carry the economy on resume and after a change only');
  // build 66: the economy is announced at the START of the next tick (the value loop commits after the tick returns), so the last tick's change has no next tick yet
  assert.equal(econMsgs, 1 + D.slice(0, TICKS - 1).filter(x => x.timing.valueTx > 0).length, 'economy messages: once at the start, then at the next tick after a change');
  assert.ok(econMsgs < TICKS / 2, 'too many economy messages');
  const tickModeEcon = tickK.traffic.filter(([k]) => k === 'economy').length;
  assert.equal(tickModeEcon, TICKS, 'AMANN_SETTLE=tick keeps the build 64 economy message every tick');
  console.log(`(3) clock mode, point: ${TICKS} tick messages, ${withEconomy} carry the economy (resume + after a change); ${econMsgs} combat.economy messages for ${changes} ticks that moved value (tick mode: ${tickModeEcon}, one per tick as in build 64)`);

  // (4) the real gateway
  const gateway = await (async () => {
    const http = require('http'); load(NEW, 'point');
    const {createBus} = require(path.join(NEW, 'prototypes/shared/bus.js'));
    const snaps = async feed => {
      const bus = createBus(), gw = require(path.join(NEW, 'prototypes/02-combat/server.js')).startGateway(bus, {interestRadius: 0});
      await new Promise(r => gw.server.listen(0, '127.0.0.1', r));
      const got = [], perf = []; let buf = '';
      await new Promise(resolve => {
        http.get({host: '127.0.0.1', port: gw.server.address().port, path: '/events'}, res => {
          res.setEncoding('utf8');
          res.on('data', chunk => { buf += chunk; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const block = buf.slice(0, i); buf = buf.slice(i + 2); const type = (block.match(/^event: (.*)$/m) || [])[1], data = (block.match(/^data: (.*)$/m) || [])[1]; if (type === 'hello') resolve(); if (type === 'snap') got.push(JSON.parse(data)); if (type === 'perf') perf.push(JSON.parse(data)); } });
        });
      });
      bus.publish('sim.settings', {...wire(settings), simWorkers: ptK.WORKER_COUNT});
      feed(bus);
      await new Promise(r => setTimeout(r, 100));
      bus.publish('sim.perf', {stepMs: 1}); await new Promise(r => setTimeout(r, 50));
      gw.server.closeAllConnections?.(); await new Promise(r => gw.server.close(r));
      return {got, perf};
    };
    return {fromState: await snaps(bus => C.forEach(x => bus.publish('state.full', x.frame))), fromSlices: await snaps(bus => { for (const [kind, m] of ptK.traffic.slice()) bus.publish(kind === 'slice' ? 'combat.slice.' + m.shard : 'combat.economy', m); })};
  })();
  const sl = gateway.fromSlices, st = gateway.fromState;
  assert.equal(sl.got.length, TICKS, 'gateway emitted ' + sl.got.length + ' snapshots from slices');
  for (let i = 0; i < sl.got.length; i++) assert.deepStrictEqual(wire(sl.got[i]), wire(st.got[i]), 'gateway snapshot from slices differs from the conductor frame at tick ' + (i + 1));
  assert.ok(Number.isFinite(sl.perf[sl.perf.length - 1].gatewayMergeMs), 'gatewayMergeMs missing');
  console.log(`(4) real gateway: ${sl.got.length} snapshots built from combat.slice.* and the latest combat.economy (no economy wait) equal the conductor-mode point frames; gatewayMergeMs=${sl.perf[sl.perf.length - 1].gatewayMergeMs}`);

  // (5) failure with a tally waiting
  const fk = world(NEW, 'clock', 'point', pick), {createClockWorker} = fk.M('clock-worker'); await fk.c.start(wire(settings));
  for (let extra = 0; extra < 30 && !(extra > 0 && fk.c.lastStepMetrics().mineTally > 0 && fk.c.currentTick() > 8); extra++) { await fk.c.step({seats: settings.dropSeats}); await fk.c.valueIdle(); }
  assert.ok(fk.c.lastStepMetrics().mineTally > 0, 'no tally to leave waiting');
  const totalBefore = fk.total(), holdsBefore = fk.holds(), tallyBefore = fk.c.lastStepMetrics().mineTally, tickBefore = fk.c.currentTick();
  fk.workers[1].close();
  let failure = null; try { await fk.c.step({seats: settings.dropSeats}); } catch (e) { failure = e; }
  assert.ok(failure && failure.code === 'CLOCK_ACK_TIMEOUT', 'expected CLOCK_ACK_TIMEOUT, got ' + (failure && (failure.code || failure.message)));
  fk.workers[1] = createClockWorker({bus: fk.bus, shard: 1, runtime: fk.runtimes[1], trust: fk.trust, offerSlice: r => fk.offer(1, r)});
  await fk.c.recover();
  assert.equal(fk.total(), totalBefore, 'value changed over the failure and recovery');
  const holdsAtRestore = fk.holds(); assert.equal(holdsAtRestore, holdsBefore, 'the waiting tally must be dropped on recovery, not settled (no double mining after the rewind)');
  const restored = fk.c.currentTick(); for (let i = 0; i < 12; i++) await fk.c.step({seats: settings.dropSeats});
  assert.equal(fk.total(), totalBefore); assert.equal(fk.c.currentTick(), restored + 12);
  console.log(`(5) a silent worker failed clock tick ${tickBefore} with ${tallyBefore} tally entries waiting: recovery dropped them, not settled (holds ${holdsBefore} -> ${holdsAtRestore} right after the recovery, total ${totalBefore} unchanged), restored to tick ${restored}, 12 more ticks ran`);
  [tickC, tickK, ptC, ptK, fk].forEach(w => w.close());
  console.log('PASS in ' + (Date.now() - t0) + ' ms');
})().catch(e => { console.error('FAIL', e.stack ? String(e.stack).slice(0, 2500) : e); process.exit(1); });
